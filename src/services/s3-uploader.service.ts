import { Injectable } from '@nestjs/common';
import { S3 } from 'aws-sdk';
import { Readable } from 'stream';

@Injectable()
export class S3UploaderService {
  private readonly bucketName = process.env.APP_AWS_S3_NAME;
  private readonly region = process.env.APP_AWS_REGION;
  private readonly accessKey = process.env.APP_AWS_ACCESS_KEY;
  private readonly secretKey = process.env.APP_AWS_SECRET_KEY;
  private sdk: S3;

  constructor() {
    this.sdk = new S3({
      region: this.region,
      accessKeyId: this.accessKey,
      secretAccessKey: this.secretKey,
    });
  }

  async uploadFile(file: any): Promise<string> {
    const location = await this.uploadS3(file);
    // ✅ Explicitly clear buffer reference
    if (file.buffer) {
      file.buffer = null;
    }
    return location;
  }

  private async uploadS3(file: any): Promise<string> {
    // ✅ Use streaming for large files
    const body =
      file.size > 5 * 1024 * 1024 ? Readable.from(file.buffer) : file.buffer;

    const params = {
      Bucket: this.bucketName,
      Key: file.originalname,
      ContentType: file.mimetype,
      Body: body,
    };

    return new Promise((resolve, reject) => {
      this.sdk.upload(params, (err, data) => {
        if (err) reject(err.message);
        resolve(data.Location);
      });
    });
  }
}
