import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import {
  getMe,
  getAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  changePassword,
} from "../controllers/adminController.js";

const router = Router();

router.get("/me", requireAuth, getMe);
router.get("/users", requireAuth, getAdmins);
router.post("/users", requireAuth, upload.single("image"), createAdmin);
router.put("/users/:id", requireAuth, upload.single("image"), updateAdmin);
router.delete("/users/:id", requireAuth, deleteAdmin);
router.post("/change-password", requireAuth, changePassword);

export default router;