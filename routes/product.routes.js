const express = require("express")
const router = express.Router()
const { protect, authorizeRole } = require("../middleware/auth.middleware.js")
const mongoose = require("mongoose")
const Product = require("../models/product.model.js")
const multer = require("multer")

const upload = multer({ storage: multer.memoryStorage() })

// Upload helper
function uploadToGridFS(bucket, file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve(null)

        const uploadStream = bucket.openUploadStream(file.originalname, {
            contentType: file.mimetype
        })

        uploadStream.end(file.buffer)

        uploadStream.on("finish", () => {
            // ✅ Convert ObjectId → string (IMPORTANT for your schema)
            resolve(uploadStream.id.toString())
        })

        uploadStream.on("error", reject)
    })
}


// ✅ ADMIN ADD PRODUCT
router.post(
    "/add-product",
    protect,
    authorizeRole("admin"),
    upload.array("images", 5),
    async (req, res) => {
        try {
            const { name, description, price, category, quantity } = req.body

            // ✅ Validation
            if (!name || !price || !category || !quantity) {
                return res.status(400).json({
                    message: "Required fields missing"
                })
            }

            const bucket = req.app.locals.bucket
            const imageIds = []

            // ✅ Upload images
            if (req.files && req.files.length > 0) {
                for (let file of req.files) {
                    const id = await uploadToGridFS(bucket, file)
                    if (id) imageIds.push(id)
                }
            }

            // ✅ Create product
            const newProduct = await Product.create({
                name,
                description,
                price,
                category,
                quantity,
                images: imageIds,
                createdBy: req.user._id   // 🔥 IMPORTANT
            })

            res.status(201).json({
                message: "Product added successfully",
                product: newProduct
            })

        } catch (err) {
            console.log(err)
            res.status(500).json({
                message: "Error while adding product"
            })
        }
    }
)

router.put(
  "/update-product/:id",
  protect,
  authorizeRole("admin"),
  upload.array("images", 5),
  async (req, res) => {
    try {
      const { name, description, price, category, quantity } = req.body
      const bucket = req.app.locals.bucket

      const product = await Product.findById(req.params.id)

      if (!product) {
        return res.status(404).json({ message: "Product not found" })
      }

      // ✅ Update fields
      if (name) product.name = name
      if (description) product.description = description
      if (price) product.price = price
      if (category) product.category = category
      if (quantity) product.quantity = quantity

      // ✅ Upload new images (optional)
      if (req.files && req.files.length > 0) {
        const newImageIds = []

        for (let file of req.files) {
          const id = await uploadToGridFS(bucket, file)
          if (id) newImageIds.push(id)
        }

        // Replace old images (or you can append if needed)
        product.images = newImageIds
      }

      await product.save()

      res.status(200).json({
        message: "Product updated successfully",
        product
      })

    } catch (err) {
      console.log(err)
      res.status(500).json({ message: "Error updating product" })
    }
  }
)

router.delete(
  "/delete-product/:id",
  protect,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const product = await Product.findById(req.params.id)

      if (!product) {
        return res.status(404).json({ message: "Product not found" })
      }

      const bucket = req.app.locals.bucket

      // ✅ Delete images from GridFS
      for (let imgId of product.images) {
        try {
          await bucket.delete(new mongoose.Types.ObjectId(imgId))
        } catch (err) {
          console.log("Image delete error:", err.message)
        }
      }

      await product.deleteOne()

      res.status(200).json({
        message: "Product deleted successfully"
      })

    } catch (err) {
      console.log(err)
      res.status(500).json({ message: "Error deleting product" })
    }
  }
)

router.get("/all-products", async (req, res) => {
  try {
    const products = await Product.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })

    // ✅ Attach image URLs
    const updatedProducts = products.map(product => ({
      ...product._doc,
      images: product.images.map(
        id => `${req.protocol}://${req.get("host")}/api/product/image/${id}`
      )
    }))

    res.status(200).json(updatedProducts)

  } catch (err) {
    console.log(err)
    res.status(500).json({ message: "Error fetching products" })
  }
})

//getting admin products only
router.get(
  "/my-products",
  protect,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const products = await Product.find({
        createdBy: req.user._id
      })
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })

      const updatedProducts = products.map(product => ({
        ...product._doc,
        images: product.images.map(
          id => `${req.protocol}://${req.get("host")}/api/product/image/${id}`
        )
      }))

      res.status(200).json(updatedProducts)

    } catch (err) {
      console.log(err)
      res.status(500).json({ message: "Error fetching admin products" })
    }
  }
)

router.get(
  "/all-users",
  protect,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const users = await User.find()
        .select("-password -refreshToken -otp -otpExpired") // ✅ hide sensitive data
        .sort({ createdAt: -1 });

      res.status(200).json({
        count: users.length,
        users
      });

    } catch (err) {
      console.log(err);
      res.status(500).json({
        message: "Error fetching users"
      });
    }
  }
);

module.exports = router