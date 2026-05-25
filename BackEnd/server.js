import { config } from "dotenv";
import exp from "express";
import {connect} from "mongoose";
import {userApp} from "./APIs/userApi.js";
import cors from "cors";
import { MongoMemoryServer } from "mongodb-memory-server";
config();


const App = exp();
// add cors
const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL, 'http://localhost:5173']
  : ['http://localhost:5173'];

App.use(cors({ origin: allowedOrigins }));
// json parser
App.use(exp.json());


// routing api
App.use("/user-api",userApp);

const Connection = async() => {
    try{
        let dbUrl = process.env.DB_URL || "mongodb://localhost:27017/user_management";
        const isLocal = dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1");
        
        if (isLocal) {
            try {
                // Try connecting to local mongodb with a short timeout (2s)
                await connect(dbUrl, { serverSelectionTimeoutMS: 2000 });
                console.log("Connected to local MongoDB successfully");
            } catch (localErr) {
                console.log("Local MongoDB not available. Starting in-memory MongoDB...");
                const mongoServer = await MongoMemoryServer.create();
                dbUrl = mongoServer.getUri();
                await connect(dbUrl);
                console.log("Connected to in-memory MongoDB successfully at:", dbUrl);
            }
        } else {
            await connect(dbUrl);
            console.log("Connected to MongoDB successfully");
        }
        
        const port = process.env.PORT || 5000;
        App.listen(port, () => console.log(`listening on port ${port}`));
    }catch(err){
        console.log(err.message);
    }
}

Connection();



// error handling middleware
App.use((err, req, res, next) => {
  console.log(err)
  // Mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation failed",
      errors: err.errors,
    });
  }
  // Invalid ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid ID format",
    });
  }
  // Duplicate key
  if (err.code === 11000) {
    return res.status(409).json({
      message: "Duplicate field value",
    });
  }
  res.status(500).json({
    message: "Internal Server Error",
  });
});