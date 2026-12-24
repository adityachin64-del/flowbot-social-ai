import { S3Client } from "@aws-sdk/client-s3";
let client:S3Client|undefined;
export function getStorage(){
 const endpoint=process.env.S3_ENDPOINT;const region=process.env.S3_REGION||"auto";
 const bucket=process.env.S3_BUCKET;const accessKeyId=process.env.S3_ACCESS_KEY_ID;const secretAccessKey=process.env.S3_SECRET_ACCESS_KEY;
 if(!endpoint||!bucket||!accessKeyId||!secretAccessKey)throw new Error("Object storage is not configured.");
 client??=new S3Client({region,endpoint,forcePathStyle:true,credentials:{accessKeyId,secretAccessKey}});
 return {client,bucket};
}
