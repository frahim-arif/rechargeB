
const express = require("express");
const router = express.Router();

const Notification = require("../models/Notification");
const User = require("../models/User");

const {
  verifyToken,
  requireAdmin,
} = require("../middleware/auth.middleware");

/* =====================================
   ADMIN: SEND NOTIFICATION
===================================== */

router.post(
  "/admin",
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { title, message, recipientType, userIds } = req.body;

      if (!title?.trim() || !message?.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title and message are required",
        });
      }

      const type = recipientType || "all";

      if (!["all", "selected"].includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid recipient type",
        });
      }

      let recipients = [];

      if (type === "selected") {
        if (!Array.isArray(userIds) || userIds.length === 0) {
          return res.status(400).json({
            success: false,
            message: "Select at least one customer",
          });
        }

        const validUsers = await User.find({
          _id: { $in: userIds },
          role: { $ne: "admin" },
        }).select("_id");

        if (validUsers.length !== new Set(userIds.map(String)).size) {
          return res.status(400).json({
            success: false,
            message: "One or more selected users are invalid",
          });
        }

        recipients = validUsers.map((user) => user._id);
      }

      const notification = await Notification.create({
        title: title.trim(),
        message: message.trim(),
        recipientType: type,
        userIds: recipients,
        createdBy: req.user.id,
      });

      return res.status(201).json({
        success: true,
        message: "Notification sent successfully",
        notification,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================
   ADMIN: NOTIFICATION HISTORY
===================================== */

router.get(
  "/admin",
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const notifications = await Notification.find()
        .populate("createdBy", "name email")
        .populate("userIds", "name email")
        .sort({ createdAt: -1 });

      return res.json({
        success: true,
        notifications,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================
   ADMIN: DELETE NOTIFICATION
===================================== */

router.delete(
  "/admin/:id",
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const notification = await Notification.findByIdAndDelete(
        req.params.id
      );

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: "Notification not found",
        });
      }

      return res.json({
        success: true,
        message: "Notification deleted successfully",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================
   CUSTOMER: MY NOTIFICATIONS
===================================== */

router.get("/me", verifyToken, async (req, res) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { recipientType: "all" },
        {
          recipientType: "selected",
          userIds: req.user.id,
        },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    const data = notifications.map((item) => ({
      ...item,
      isRead: item.readBy.some(
        (id) => id.toString() === req.user.id
      ),
    }));

    return res.json({
      success: true,
      notifications: data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* =====================================
   CUSTOMER: MARK AS READ
===================================== */

router.patch("/:id/read", verifyToken, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        $or: [
          { recipientType: "all" },
          {
            recipientType: "selected",
            userIds: req.user.id,
          },
        ],
      },
      {
        $addToSet: {
          readBy: req.user.id,
        },
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
