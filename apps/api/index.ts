import express from "express";
import orderRouter from "./src/orders";
import {signup, signin} from "./src/auth/auth.controller";
import  fillsRouter from "./src/fills";
import  positionRouter from "./src/positions";
import  accountRouter from "./src/account";
import assetRouter from "./src/assets"

const app = express();

app.use(express.json());

app.post("/signup", signup);
app.post("/signin", signin);
app.use("/orders", orderRouter);
app.use("/fills", fillsRouter);
app.use("/positions", positionRouter);
app.use("/account", accountRouter);
app.use("/asset", assetRouter)


app.listen(3005, () => {
  console.log("Server running on port 3005");
});