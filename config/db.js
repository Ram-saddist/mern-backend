const mongoose = require("mongoose");
const {GridFSBucket}= require("mongodb")


const connectDB = async (app) => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URL);

    console.log(`✅ MongoDB Connected`);
    const bucket=new GridFSBucket(mongoose.connection.db,{
            bucketName:"uploads"
        })
        app.locals.bucket=bucket
  } catch (error) {
    console.error("❌ DB Connection Error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;