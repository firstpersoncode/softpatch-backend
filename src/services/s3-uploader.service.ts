import { Injectable } from '@nestjs/common';
import { S3 } from 'aws-sdk';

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
    return location;
  }

  private async uploadS3(file: any): Promise<string> {
    const params = {
      Bucket: this.bucketName,
      Key: file.originalname,
      ContentType: file.mimetype,
      Body: file.buffer,
    };

    return new Promise((resolve, reject) => {
      this.sdk.upload(params, (err, data) => {
        if (err) reject(err.message);
        resolve(data.Location);
      });
    });
  }
}
