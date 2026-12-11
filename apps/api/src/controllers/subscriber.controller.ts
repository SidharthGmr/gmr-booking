import { CreateSubscriberModel, CustomResponse, ListResponseDto, SubscriberDto, SubscriberFilterParams } from "@cms/types";
import { Request, Response } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import IUnitOfService from "../services/interfaces/iunitof.service";
import { signFormSubmissionToken } from "../utils/page-access.util";

export class SubscriberController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  // Public signup: no token required.
  subscribePublic = async (req: Request, res: Response): Promise<Response<CustomResponse<SubscriberDto>>> => {
    const body = req.body as CreateSubscriberModel;

    const { subscriber, already } = await this.unitOfService.Subscriber.subscribe(body.email);
    // The token unlocks CMS pages conditioned on this form (see page-access.util.ts).
    const data = { ...subscriber, formToken: signFormSubmissionToken('subscribe') };
    if (already) {
      return res.status(200).json({ success: true, message: "You are already subscribed", data });
    }
    return res.status(201).json({ success: true, message: "Subscribed - welcome aboard", data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<SubscriberDto>>>> => {
    const filters: SubscriberFilterParams = Object.fromEntries(
      Object.entries({
        search: req.query["search"] as string | undefined,
        active: req.query["active"] !== undefined ? req.query["active"] === "true" : undefined,
        page: req.query["page"] ? parseInt(req.query["page"] as string, 10) : undefined,
        recordPerPage: req.query["recordPerPage"] ? parseInt(req.query["recordPerPage"] as string, 10) : undefined,
        showAllRecords: req.query["showAllRecords"] === "true" ? true : undefined,
        sortBy: req.query["sortBy"] as string | undefined,
        sortDirection: req.query["sortDirection"] as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Subscriber.getAll(filters);
    return res.status(200).json({ success: true, message: "Subscribers fetched successfully", data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<SubscriberDto>>> => {
    const id = parseInt(req.params["id"] as string);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid id" });

    const data = await this.unitOfService.Subscriber.delete(id);
    return res.status(200).json({ success: true, message: "Subscriber deleted successfully", data });
  };
}
