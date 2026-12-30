import { Router } from "express";
import { editorialBoardRoutes } from "./editorial-board/editorialBoard.routes.js";

export const journalsModule = Router();

journalsModule.use("/editorial-board", editorialBoardRoutes);
