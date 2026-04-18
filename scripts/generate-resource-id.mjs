import { ObjectId } from "mongodb";

// Prints a new MongoDB ObjectId (24 hex chars) suitable for FILE_MANAGER_RESOURCE_ID
// when your file API requires a Mongo ObjectId string.
console.log(new ObjectId().toHexString());
