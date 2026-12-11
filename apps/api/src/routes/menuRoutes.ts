import { MenuItemValidator, MenuValidator, ReorderMenuItemsValidator, UpdateMenuItemValidator, UpdateMenuValidator } from '@cms/types';
import { Role } from '@prisma/client';
import { Router } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MenuController } from '../controllers/menu.controller';
import asyncHandler from '../middleware/asyncHandler.middleware';
import { authenticateToken } from '../middleware/authentication.middleware';
import authorization from '../middleware/authorization.middleware';
import { validate } from '../middleware/validate';

const menuRouter = Router();
const menuController = container.get<MenuController>(TYPES.MenuController);

// Navigation is site structure rather than content, so editors do not rearrange it.
// Website content is the super admin's alone (sidebar and middleware mirror this).
const MENU_ADMIN_ROLES = [Role.SUPER_ADMIN];

/**
 * @swagger
 * tags:
 *   - name: Menu
 *     description: Header and footer navigation menus
 */

/**
 * @swagger
 * /menus/public/{location}:
 *   get:
 *     summary: Published menus for one location
 *     tags: [Menu]
 *     description: Public navigation. Only Published menus and Published items are returned, with submenus nested under each item's children.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: location
 *         schema:
 *           type: string
 *           enum: [header, footer]
 *         required: true
 *     responses:
 *       200:
 *         description: Menus fetched successfully
 *       400:
 *         description: Location must be header or footer
 */
menuRouter.get('/public/:location', asyncHandler(menuController.getPublicByLocation));

/**
 * @swagger
 * /menus:
 *   post:
 *     summary: Create a menu
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: The slug is derived from the name when omitted, and suffixed if taken.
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
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *               location:
 *                 type: string
 *                 enum: [HEADER, FOOTER]
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Draft, Published, Trash]
 *               displayOrder:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Menu created successfully
 *       400:
 *         description: Validation failed
 *       403:
 *         description: Not enough permissions
 */
menuRouter.post('/', authenticateToken, authorization(MENU_ADMIN_ROLES), validate(MenuValidator), asyncHandler(menuController.create));

/**
 * @swagger
 * /menus:
 *   get:
 *     summary: List menus
 *     tags: [Menu]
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
 *         name: location
 *         schema:
 *           type: string
 *           enum: [HEADER, FOOTER]
 *         required: false
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Draft, Published, Trash]
 *         required: false
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         required: false
 *       - in: query
 *         name: showAllRecords
 *         schema:
 *           type: boolean
 *         required: false
 *     responses:
 *       200:
 *         description: Menus fetched successfully
 */
menuRouter.get('/', authenticateToken, authorization(MENU_ADMIN_ROLES), asyncHandler(menuController.getAll));

// Registered before '/:id': Express matches in order, so PUT /menus/items/5 would otherwise
// bind id='items' on the menu route and fail as an invalid id.

/**
 * @swagger
 * /menus/items/{itemId}:
 *   put:
 *     summary: Update a menu link
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: url and cmsPageId are mutually exclusive - setting one clears the other.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: itemId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Menu item updated successfully
 *       404:
 *         description: Menu item not found
 */
menuRouter.put('/items/:itemId', authenticateToken, authorization(MENU_ADMIN_ROLES), validate(UpdateMenuItemValidator), asyncHandler(menuController.updateItem));

/**
 * @swagger
 * /menus/items/{itemId}:
 *   delete:
 *     summary: Delete a menu link
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: Deleting a top-level link deletes its submenu entries with it.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: itemId
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Menu item deleted successfully
 *       404:
 *         description: Menu item not found
 */
menuRouter.delete('/items/:itemId', authenticateToken, authorization(MENU_ADMIN_ROLES), asyncHandler(menuController.deleteItem));

/**
 * @swagger
 * /menus/{id}:
 *   get:
 *     summary: Read one menu with its full item tree
 *     tags: [Menu]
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
 *         description: Menu fetched successfully
 *       404:
 *         description: Menu not found
 */
menuRouter.get('/:id', authenticateToken, authorization(MENU_ADMIN_ROLES), asyncHandler(menuController.getById));

/**
 * @swagger
 * /menus/{id}:
 *   put:
 *     summary: Update a menu
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: Omitted optional fields are left unchanged. Editing the slug moves the menu's key; changing only the name does not.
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
 *         description: Menu updated successfully
 *       404:
 *         description: Menu not found
 */
menuRouter.put('/:id', authenticateToken, authorization(MENU_ADMIN_ROLES), validate(UpdateMenuValidator), asyncHandler(menuController.update));

/**
 * @swagger
 * /menus/{id}:
 *   delete:
 *     summary: Delete a menu
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: Deletes the menu and every item in it, including submenus.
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
 *         description: Menu deleted successfully
 *       404:
 *         description: Menu not found
 */
menuRouter.delete('/:id', authenticateToken, authorization(MENU_ADMIN_ROLES), asyncHandler(menuController.delete));

/**
 * @swagger
 * /menus/{id}/items:
 *   post:
 *     summary: Add a link to a menu
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: Pass parentId to nest the link as a submenu entry. Give either url or cmsPageId - a page link resolves its own URL, so it survives a slug rename.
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
 *             required:
 *               - label
 *             properties:
 *               label:
 *                 type: string
 *               url:
 *                 type: string
 *               cmsPageId:
 *                 type: integer
 *               parentId:
 *                 type: integer
 *               target:
 *                 type: string
 *                 enum: [_self, _blank]
 *               icon:
 *                 type: string
 *               displayOrder:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [Draft, Published, Trash]
 *     responses:
 *       201:
 *         description: Menu item added successfully
 *       400:
 *         description: Validation failed
 *       404:
 *         description: Menu not found
 */
menuRouter.post('/:id/items', authenticateToken, authorization(MENU_ADMIN_ROLES), validate(MenuItemValidator), asyncHandler(menuController.addItem));

/**
 * @swagger
 * /menus/{id}/items/reorder:
 *   put:
 *     summary: Apply a drag-and-drop reorder
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     description: Writes every move in one transaction, so the menu is never left half-moved. Rejects items from another menu and nesting deeper than one submenu level.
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
 *             required:
 *               - items
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [id, displayOrder]
 *                   properties:
 *                     id:
 *                       type: integer
 *                     parentId:
 *                       type: integer
 *                       nullable: true
 *                     displayOrder:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Menu reordered successfully
 *       400:
 *         description: Validation failed
 */
menuRouter.put('/:id/items/reorder', authenticateToken, authorization(MENU_ADMIN_ROLES), validate(ReorderMenuItemsValidator), asyncHandler(menuController.reorderItems));

export default menuRouter;
