const { MongoClient, ServerApiVersion } = require("mongodb");

const globalForMongo = globalThis;

const getMongoClient = () =>{

  const uri = process.env.URI;
   if(!uri){
    throw new Error ("Missing Mongo URI")
   }

   if(!globalForMongo.MongoClient){
    globalForMongo.MongoClient = new MongoClient(uri, {
    serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
    })
      }
      return globalForMongo.MongoClient
}

// Create a MongoClient with a MongoClientOptions object to set the Stable API version


export const dbConnect = (collectionName) => {
  const dbName = process.env.DB_NAME;
  if(!dbName){
    throw new Error ("Missing environment veriable")
  }
  return getMongoClient().db(dbName).collection(collectionName)
};
