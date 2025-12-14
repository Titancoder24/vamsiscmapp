const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

exports.uploadFileToS3 = async (file) => {
  const fileExtension = file.originalname.split('.').pop();
  const key = `uploads/${uuidv4()}.${fileExtension}`;
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    // Remove ACL since bucket doesn't allow it
  };
  // await s3.upload(params).promise();
  // return `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
   const uploadResult = await s3.upload(params).promise();
  return uploadResult.Location; // Return the S3 URL
};

// Download file
exports.getFileFromS3 = async (key) => {
  console.log('📥 Downloading file from S3...');
  console.log('🔑 S3 Key:', key);
  console.log('🪣 S3 Bucket:', process.env.S3_BUCKET_NAME);
  
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
  };

  try {
    const file = await s3.getObject(params).promise();
    console.log('✅ File downloaded from S3 successfully');
    console.log('📄 File size:', file.Body.length, 'bytes');
    console.log('📄 Content type:', file.ContentType);
    return file.Body; // Buffer
  } catch (error) {
    console.error('❌ S3 download error:', error);
    throw error;
  }
};

// Generate presigned URL for viewing file
exports.getPresignedUrl = async (s3Url, expiration = 3600) => {
  try {
    console.log('🔗 Starting presigned URL generation...');
    console.log('📋 S3 URL:', s3Url);
    console.log('⏰ Expiration:', expiration, 'seconds');
    
    if (!process.env.S3_BUCKET_NAME) {
      throw new Error('S3_BUCKET_NAME environment variable is not configured');
    }
    
    if (!process.env.AWS_ACCESS_KEY_ID) {
      throw new Error('AWS_ACCESS_KEY_ID environment variable is not configured');
    }
    
    if (!process.env.AWS_SECRET_ACCESS_KEY) {
      throw new Error('AWS_SECRET_ACCESS_KEY environment variable is not configured');
    }

    // Extract key from S3 URL
    const url = new URL(s3Url);
    const key = url.pathname.substring(1); // Remove leading slash
    
    console.log('🔑 Extracted S3 key:', key);
    console.log('🪣 S3 bucket:', process.env.S3_BUCKET_NAME);
    
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Expires: expiration, // URL expires in 1 hour by default
    };

    console.log('📝 S3 params:', params);
    console.log(`🔗 Generating presigned URL for: ${key}`);
    
    const presignedUrl = await s3.getSignedUrlPromise('getObject', params);
    console.log(`✅ Presigned URL generated successfully`);
    console.log('🔗 Generated URL:', presignedUrl.substring(0, 100) + '...');
    return presignedUrl;
  } catch (error) {
    console.error('❌ Presigned URL Error:', error.message);
    console.error('❌ Error code:', error.code);
    console.error('❌ Error statusCode:', error.statusCode);
    
    if (error.code === 'AccessDenied') {
      throw new Error('Access denied to generate presigned URL. Please check your AWS credentials and S3 bucket permissions.');
    } else if (error.code === 'NoSuchBucket') {
      throw new Error(`S3 bucket '${process.env.S3_BUCKET_NAME}' does not exist.`);
    } else if (error.code === 'NoSuchKey') {
      throw new Error(`File not found in S3 bucket: ${key}`);
    } else {
      console.error('Falling back to original URL due to presigned URL generation failure');
      throw error; // Don't fallback, let the error propagate
    }
  }
};