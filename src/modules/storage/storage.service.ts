import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
const sharp = require('sharp');

export interface UploadResult {
  url: string;
  filename: string;
  size: number;
  format: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir = this.configService.get<string>('UPLOAD_DIR', './uploads');
    this.ensureDirectoryExists(this.uploadDir);
    this.ensureDirectoryExists(path.join(this.uploadDir, 'tickets'));
    this.ensureDirectoryExists(path.join(this.uploadDir, 'resolutions'));
  }

  private ensureDirectoryExists(dirPath: string) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true, mode: 0o777 });
    }
    try {
      fs.chmodSync(dirPath, 0o777);
    } catch {
      // Ignora error si no es el owner
    }
  }

  /**
   * Procesa, optimiza y almacena una imagen en disco o S3.
   * Si isAnonymous es TRUE, se purgan de forma estricta todos los metadatos EXIF sensibles
   * (modelo de cámara, número de serie, geolocalización incrustada, timestamps de hardware).
   */
  async processAndSaveImage(
    file: Express.Multer.File,
    options: {
      subfolder?: 'tickets' | 'resolutions' | 'general';
      isAnonymous?: boolean;
    } = {},
  ): Promise<UploadResult> {
    const subfolder = options.subfolder || 'general';
    const targetDir = path.join(this.uploadDir, subfolder);
    this.ensureDirectoryExists(targetDir);

    const fileHash = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    const finalFilename = `${fileHash}_${timestamp}.webp`;
    const finalPath = path.join(targetDir, finalFilename);

    let pipeline = sharp(file.buffer);

    // Auto-rotar según orientación física antes de limpiar metadatos
    pipeline = pipeline.rotate();

    if (options.isAnonymous) {
      // PURGA ESTRICTA DE METADATOS EXIF PARA MODO ANÓNIMO:
      // Sharp por defecto no incluye metadatos en WebP a menos que se use .withMetadata().
      // Al no invocar .withMetadata(), se eliminan GPS EXIF, MakerNote, IPTC y XMP.
      this.logger.log(
        `[Privacidad] Purgando metadatos EXIF sensibles para reporte anónimo`,
      );
    }

    // Compresión y conversión a WebP de alto rendimiento
    await pipeline
      .resize(1920, 1080, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 80, effort: 4 })
      .toFile(finalPath);

    const stats = fs.statSync(finalPath);
    const publicUrl = `/uploads/${subfolder}/${finalFilename}`;

    return {
      url: publicUrl,
      filename: finalFilename,
      size: stats.size,
      format: 'webp',
    };
  }
}
