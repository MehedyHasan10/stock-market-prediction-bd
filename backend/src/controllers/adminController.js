import bcrypt from "bcryptjs";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";

export async function getMe(req, res) {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash").lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function getAdmins(req, res) {
  try {
    const rows = await User.find().select("-passwordHash").sort({ createdAt: -1 }).lean();
    return res.json({ rows });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function createAdmin(req, res) {
  try {
    const { name, email, password, role = "ADMIN" } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      imageUrl: req.file?.path || "",
      imagePublicId: req.file?.filename || "",
    });

    return res.status(201).json({
      message: "Admin created",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        imageUrl: user.imageUrl,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function updateAdmin(req, res) {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "Admin not found" });

    if (email && email.toLowerCase() !== user.email) {
      const exists = await User.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
      if (exists) return res.status(400).json({ message: "Email already exists" });
      user.email = email.toLowerCase();
    }

    if (name) user.name = name;
    if (role) user.role = role;

    if (req.file?.path) {
      if (user.imagePublicId) {
        await cloudinary.uploader.destroy(user.imagePublicId).catch(() => {});
      }
      user.imageUrl = req.file.path;
      user.imagePublicId = req.file.filename || "";
    }

    await user.save();

    return res.json({
      message: "Admin updated",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        imageUrl: user.imageUrl,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function deleteAdmin(req, res) {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "Admin not found" });

    if (user.imagePublicId) {
      await cloudinary.uploader.destroy(user.imagePublicId).catch(() => {});
    }

    await user.deleteOne();
    return res.json({ message: "Admin deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({ message: "Password changed successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}