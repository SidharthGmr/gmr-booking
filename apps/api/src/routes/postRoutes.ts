import { PostValidator, UpdatePostValidator } from "@cms/types";
import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { PostController } from "../controllers/post.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";

const postRouter = Router();
const postController = container.get<PostController>(TYPES.PostController);

// Editors exist to write the blog, so unlike pages they do get write access here.
// Website content is the super admin's alone (sidebar and middleware mirror this).
const POST_WRITE_ROLES = [Role.SUPER_ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Post
 *     description: Blog posts
 */

/**
 * @swagger
 * /posts/public:
 *   get:
 *     summary: List published posts
 *     tags: [Post]
 *     description: Public blog index. Only Published, non-deleted rows are returned; the status filter is ignored here.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         required: false
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         required: false
 *       - in: query
 *         name: isFeatured
 *         schema:
 *           type: boolean
 *         required: false
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         required: false
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         required: false
 *       - in: query
 *         name: recordPerPage
 *         schema:
 *           type: integer
 *         required: false
 *     responses:
 *       200:
 *         description: Posts fetched successfully
 */
postRouter.get("/public", asyncHandler(postController.getAllPublic));

/**
 * @swagger
 * /posts/sitemap:
 *   get:
 *     summary: Published post slugs for the sitemap
 *     tags: [Post]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     responses:
 *       200:
 *         description: Sitemap entries fetched successfully
 */
postRouter.get("/sitemap", asyncHandler(postController.getSitemapEntries));

/**
 * @swagger
 * /posts/public/{slug}:
 *   get:
 *     summary: Read one published post
 *     tags: [Post]
 *     description: Unpublished and deleted posts return 404, so a draft is indistinguishable from a post that never existed.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: slug
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Post fetched successfully
 *       404:
 *         description: Post not found
 */
postRouter.get("/public/:slug", asyncHandler(postController.getPublicBySlug));

/**
 * @swagger
 * /posts:
 *   post:
 *     summary: Create a post
 *     tags: [Post]
 *     security:
 *       - bearerAuth: []
 *     description: createdById is taken from the authenticated user's token, never from the body. The slug is derived from the title when omitted, and suffixed if taken.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               slug:
 *                 type: string
 *               excerpt:
 *                 type: string
 *               content:
 *                 type: string
 *               featuredImage:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Draft, Published, Unpublished, Archived]
 *               isFeatured:
 *                 type: boolean
 *               readingMinutes:
 *                 type: integer
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               categoryIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       201:
 *         description: Post created successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not enough permissions
 */
postRouter.post("/", authenticateToken, authorization(POST_WRITE_ROLES), validate(PostValidator), asyncHandler(postController.create));

/**
 * @swagger
 * /posts:
 *   get:
 *     summary: List posts
 *     tags: [Post]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Draft, Published, Unpublished, Archived]
 *         required: false
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         required: false
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         required: false
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *         required: false
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         required: false
 *       - in: query
 *         name: recordPerPage
 *         schema:
 *           type: integer
 *         required: false
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [title, slug, status, publishedAt, createdAt, updatedAt]
 *         required: false
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         required: false
 *     responses:
 *       200:
 *         description: Posts fetched successfully
 *       401:
 *         description: Unauthorized
 */
postRouter.get("/", authenticateToken, authorization(POST_WRITE_ROLES), asyncHandler(postController.getAll));

/**
 * @swagger
 * /posts/{id}:
 *   get:
 *     summary: Read one post
 *     tags: [Post]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Post fetched successfully
 *       400:
 *         description: Invalid id
 *       404:
 *         description: Post not found
 */
postRouter.get("/:id", authenticateToken, authorization(POST_WRITE_ROLES), asyncHandler(postController.getById));

/**
 * @swagger
 * /posts/{id}:
 *   put:
 *     summary: Update a post
 *     tags: [Post]
 *     security:
 *       - bearerAuth: []
 *     description: Omitted optional fields are left unchanged. Editing the slug moves the public URL; changing only the title does not.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               slug:
 *                 type: string
 *               content:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Draft, Published, Unpublished, Archived]
 *               categoryIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Post updated successfully
 *       400:
 *         description: Validation failed
 *       404:
 *         description: Post not found
 */
postRouter.put("/:id", authenticateToken, authorization(POST_WRITE_ROLES), validate(UpdatePostValidator), asyncHandler(postController.update));

/**
 * @swagger
 * /posts/{id}:
 *   delete:
 *     summary: Delete a post
 *     tags: [Post]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete - the row keeps its slug so it can be restored.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *       400:
 *         description: Invalid id
 *       404:
 *         description: Post not found
 */
postRouter.delete("/:id", authenticateToken, authorization(POST_WRITE_ROLES), asyncHandler(postController.delete));

export default postRouter;
