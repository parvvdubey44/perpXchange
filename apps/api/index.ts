import express from "express";
import { signup, signin } from "./src/auth/auth.controller";

const app = express();

app.use(express.json());

app.post("/signup", signup);
app.post("/signin", signin);

app.listen(3005, () => {
  console.log("Server running on port 3005");
});