import 'server-only';

/**
 * Leitura de metadados de foto enviados pelo celular, sem dependência nova:
 * dimensões (JPEG/PNG) e EXIF básico (data/hora de captura, aparelho e GPS)
 * direto do binário, no servidor, antes de gravar a contribuição.
 *
 * Os metadados servem só para a curadoria administrativa conferir se a foto
 * combina com o evento. Localização nunca é exibida para Irmãos comuns.
 * Qualquer falha de leitura devolve campos nulos — nunca bloqueia o envio.
 */
export interface PhotoMetadata {
  largura: number | null;
  altura: number | null;
  capturadaEm: Date | null;
  latitude: number | null;
  longitude: number | null;
  dispositivo: string | null;
}

const EMPTY: PhotoMetadata = {
  largura: null,
  altura: null,
  capturadaEm: null,
  latitude: null,
  longitude: null,
  dispositivo: null,
};

export function readPhotoMetadata(buffer: Buffer, mimeType: string): PhotoMetadata {
  try {
    if (mimeType === 'image/png') return { ...EMPTY, ...readPngDimensions(buffer) };
    if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return readJpeg(buffer);
    return EMPTY;
  } catch {
    return EMPTY;
  }
}

function readPngDimensions(buffer: Buffer): Pick<PhotoMetadata, 'largura' | 'altura'> {
  // Assinatura PNG (8 bytes) + IHDR: largura/altura em big-endian nos bytes 16-24.
  if (buffer.length < 24) return { largura: null, altura: null };
  return { largura: buffer.readUInt32BE(16), altura: buffer.readUInt32BE(20) };
}

function readJpeg(buffer: Buffer): PhotoMetadata {
  const result: PhotoMetadata = { ...EMPTY };
  let offset = 2; // pula SOI (FFD8)
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1]!;
    if (marker === 0xda) break; // início dos dados da imagem
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2) break;
    const segment = buffer.subarray(offset + 4, offset + 2 + length);

    if (marker === 0xe1 && segment.subarray(0, 6).toString('latin1') === 'Exif\0\0') {
      Object.assign(result, readExif(segment.subarray(6)));
    }
    // SOF0/SOF2 trazem altura e largura da imagem.
    if ((marker === 0xc0 || marker === 0xc2) && segment.length >= 5) {
      result.altura = segment.readUInt16BE(1);
      result.largura = segment.readUInt16BE(3);
    }
    offset += 2 + length;
  }
  return result;
}

interface TiffReader {
  littleEndian: boolean;
  readU16: (offset: number) => number;
  readU32: (offset: number) => number;
}

function readExif(tiff: Buffer): Partial<PhotoMetadata> {
  const result: Partial<PhotoMetadata> = {};
  if (tiff.length < 8) return result;
  const littleEndian = tiff.subarray(0, 2).toString('latin1') === 'II';
  const reader: TiffReader = {
    littleEndian,
    readU16: (o) => (littleEndian ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o)),
    readU32: (o) => (littleEndian ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o)),
  };
  if (reader.readU16(2) !== 42) return result;

  const ifd0 = readIfd(tiff, reader, reader.readU32(4));
  const make = readAscii(tiff, reader, ifd0.get(0x010f));
  const model = readAscii(tiff, reader, ifd0.get(0x0110));
  const device = [make, model].filter(Boolean).join(' ').trim();
  if (device) result.dispositivo = device.slice(0, 120);

  const exifPointer = ifd0.get(0x8769);
  if (exifPointer) {
    const exifIfd = readIfd(tiff, reader, entryValueOffset(reader, exifPointer));
    const dateText =
      readAscii(tiff, reader, exifIfd.get(0x9003)) ??
      readAscii(tiff, reader, ifd0.get(0x0132));
    const captured = parseExifDate(dateText);
    if (captured) result.capturadaEm = captured;
    const width = readNumber(tiff, reader, exifIfd.get(0xa002));
    const height = readNumber(tiff, reader, exifIfd.get(0xa003));
    if (width) result.largura = width;
    if (height) result.altura = height;
  } else {
    const captured = parseExifDate(readAscii(tiff, reader, ifd0.get(0x0132)));
    if (captured) result.capturadaEm = captured;
  }

  const gpsPointer = ifd0.get(0x8825);
  if (gpsPointer) {
    const gpsIfd = readIfd(tiff, reader, entryValueOffset(reader, gpsPointer));
    const latRef = readAscii(tiff, reader, gpsIfd.get(0x0001));
    const lonRef = readAscii(tiff, reader, gpsIfd.get(0x0003));
    const lat = readGpsCoordinate(tiff, reader, gpsIfd.get(0x0002));
    const lon = readGpsCoordinate(tiff, reader, gpsIfd.get(0x0004));
    if (lat !== null && lon !== null) {
      result.latitude = latRef === 'S' ? -lat : lat;
      result.longitude = lonRef === 'W' ? -lon : lon;
    }
  }
  return result;
}

interface IfdEntry {
  type: number;
  count: number;
  valueOffset: number;
}

const TYPE_SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

function readIfd(tiff: Buffer, reader: TiffReader, offset: number): Map<number, IfdEntry> {
  const entries = new Map<number, IfdEntry>();
  if (offset + 2 > tiff.length) return entries;
  const count = reader.readU16(offset);
  for (let i = 0; i < count; i += 1) {
    const entryOffset = offset + 2 + i * 12;
    if (entryOffset + 12 > tiff.length) break;
    entries.set(reader.readU16(entryOffset), {
      type: reader.readU16(entryOffset + 2),
      count: reader.readU32(entryOffset + 4),
      valueOffset: entryOffset + 8,
    });
  }
  return entries;
}

function entryValueOffset(reader: TiffReader, entry: IfdEntry): number {
  return reader.readU32(entry.valueOffset);
}

function valueBytes(tiff: Buffer, reader: TiffReader, entry: IfdEntry): Buffer | null {
  const size = (TYPE_SIZES[entry.type] ?? 1) * entry.count;
  if (size <= 4) return tiff.subarray(entry.valueOffset, entry.valueOffset + size);
  const offset = reader.readU32(entry.valueOffset);
  if (offset + size > tiff.length) return null;
  return tiff.subarray(offset, offset + size);
}

function readAscii(
  tiff: Buffer,
  reader: TiffReader,
  entry: IfdEntry | undefined,
): string | null {
  if (!entry) return null;
  const bytes = valueBytes(tiff, reader, entry);
  if (!bytes) return null;
  const text = bytes.toString('latin1').replace(/\0.*$/, '').trim();
  return text || null;
}

function readNumber(
  tiff: Buffer,
  reader: TiffReader,
  entry: IfdEntry | undefined,
): number | null {
  if (!entry) return null;
  if (entry.type === 3) return reader.readU16(entry.valueOffset);
  if (entry.type === 4) return reader.readU32(entry.valueOffset);
  return null;
}

function readRational(tiff: Buffer, reader: TiffReader, offset: number): number | null {
  if (offset + 8 > tiff.length) return null;
  const numerator = reader.readU32(offset);
  const denominator = reader.readU32(offset + 4);
  if (denominator === 0) return null;
  return numerator / denominator;
}

function readGpsCoordinate(
  tiff: Buffer,
  reader: TiffReader,
  entry: IfdEntry | undefined,
): number | null {
  if (!entry || entry.count < 3) return null;
  const offset = reader.readU32(entry.valueOffset);
  const degrees = readRational(tiff, reader, offset);
  const minutes = readRational(tiff, reader, offset + 8);
  const seconds = readRational(tiff, reader, offset + 16);
  if (degrees === null || minutes === null || seconds === null) return null;
  return degrees + minutes / 60 + seconds / 3600;
}

function parseExifDate(text: string | null): Date | null {
  if (!text) return null;
  // Formato EXIF: "AAAA:MM:DD HH:MM:SS" no horário local do aparelho.
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(text);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(
    `${year}-${month}-${day}T${hour}:${minute}:${second}-03:00`,
  );
  return Number.isNaN(date.getTime()) ? null : date;
}
