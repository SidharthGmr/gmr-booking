import express from "express";
import accountRouter from "./authRoutes";
import userRouter from "./userRoutes";
import healthRouter from "./health.routes";
import categoryRouter from "./categoryRoutes";
import postRouter from "./postRoutes";
import cmsPageRouter from "./cmsPageRoutes";
import contactMessageRouter from "./contactMessageRoutes";
import subscriberRouter from "./subscriberRoutes";
import notificationRouter from "./notificationRoutes";
import menuRouter from "./menuRoutes";
import vehicleTypeRouter from "./vehicleTypeRoutes";
import driverRouter from "./driverRoutes";
import vehicleRouter from "./vehicleRoutes";
import bookingRouter from "./bookingRoutes";
import rideRouter from "./rideRoutes";
import driverPortalRouter from "./driverPortalRoutes";
import fleetRouter, { tripLinkRouter } from "./ownFleetRoutes";
import fareRuleRouter from "./fareRuleRoutes";
import paymentRouter from "./paymentRoutes";
import reviewRouter from "./reviewRoutes";
import reportRouter from "./reportRoutes";

const routes = express.Router();

routes.use("/auth", accountRouter);
routes.use("/users", userRouter);
routes.use("/health", healthRouter);
routes.use("/categories", categoryRouter);
routes.use("/posts", postRouter);
routes.use("/cms-pages", cmsPageRouter);
routes.use("/contact-messages", contactMessageRouter);
routes.use("/subscribers", subscriberRouter);
routes.use("/notifications", notificationRouter);
routes.use("/menus", menuRouter);

// Gaddiwala Booking
routes.use("/vehicle-types", vehicleTypeRouter);
routes.use("/drivers", driverRouter);
routes.use("/vehicles", vehicleRouter);
routes.use("/bookings", bookingRouter);
routes.use("/fare-rules", fareRuleRouter);
routes.use("/payments", paymentRouter);
routes.use("/reviews", reviewRouter);
routes.use("/reports", reportRouter);

// The two self-service portals. Everything under them is scoped to the signed-in account:
// no path or query names whose rides, profile or money is being read.
routes.use("/rides", rideRouter);
routes.use("/driver", driverPortalRouter);
routes.use("/fleet", fleetRouter);
// The fleet driver's page: no bearer token, no role - the URL token is the credential.
routes.use("/trip", tripLinkRouter);

export default routes;
