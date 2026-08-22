import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse, Farm, Farmer, FarmerStatus, Pagination, PaginationQueryParams } from "@/types";

// password optional, profile fields nested under `userProfile`.
export interface CreateFarmerPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  password?: string;
  userProfile?: Record<string, any>;
}

function parseJsonArray(v: any): any {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : v;
    } catch {
      return v;
    }
  }
  return v;
}

/**
 * Normalize one production unit: farmCoordinates arrives as JSON text and is parsed to an array.
 *
 * This rebuilds the object field by field rather than spreading, so **every field the API sends has
 * to be listed here or it is silently dropped**. That is not hypothetical: `productionType`, `fish`,
 * `livestock` and `cropIds` were missing, so opening a fish farmer for editing hydrated an empty crop
 * plot — and saving would have written that back over their pond. The photo-GPS trio was missing too,
 * which is why the in-boundary check never showed on an edit.
 */
export function normalizeFarm(raw: any): Farm {
  if (!raw || typeof raw !== "object") return raw;
  return {
    id: raw.id ?? undefined,
    farmerProfileId: raw.farmerProfileId ?? raw.farmer_profile_id ?? undefined,
    regionId: raw.regionId ?? raw.region_id ?? undefined,
    farmSize: raw.farmSize ?? raw.farm_size ?? undefined,
    latitude: raw.latitude ?? undefined,
    longitude: raw.longitude ?? undefined,
    location: raw.location ?? undefined,
    state: raw.state ?? undefined,
    lga: raw.lga ?? undefined,
    landTenure: raw.landTenure ?? raw.land_tenure ?? undefined,
    farmPhoto: raw.farmPhoto ?? raw.farm_photo ?? undefined,
    photoLat: raw.photoLat ?? raw.photo_lat ?? null,
    photoLng: raw.photoLng ?? raw.photo_lng ?? null,
    photoVerified: raw.photoVerified ?? raw.photo_verified ?? null,
    farmCoordinates: parseJsonArray(raw.farmCoordinates ?? raw.farm_coordinates) || [],
    productionType: raw.productionType ?? raw.production_type ?? 'CROP',
    cropIds: parseJsonArray(raw.cropIds ?? raw.crop_ids) || [],
    // Objects, not JSON text — the projection builds them with json_build_object.
    fish: raw.fish ?? undefined,
    livestock: raw.livestock ?? undefined,
    // Legacy: the backend no longer sends crop names, but a cached response still might.
    crops: parseJsonArray(raw.crops) || [],
    createdAt: raw.createdAt ?? raw.created_at ?? undefined,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? undefined,
  };
}

export function normalizeFarmer(f: any): Farmer {
  if (!f || typeof f !== "object") return f;
  const id = f.id || f.userId || f.user_id;

  // The API now nests plots under `farms`; parse them and treat the first as the "primary" plot so
  // the list/table (which still reads flat farmSize/state/lga/crops) keeps working during the UI
  // migration. New code should read `farms` directly.
  const rawFarms = f.farms ?? f.profile?.farms ?? [];
  const farms: Farm[] = Array.isArray(rawFarms) ? rawFarms.map(normalizeFarm) : [];
  const primary: Farm = farms[0] ?? {};

  const crops = primary.crops ?? parseJsonArray(f.crops ?? f.profile?.crops) ?? [];
  // Every crop this farmer grows, across all their plots — as ids, which is what the backend sends
  // now. The `crops` name array above stays for callers that have not moved off it, but it is empty
  // for anything registered since crops became a foreign key.
  const cropIds = Array.from(new Set(farms.flatMap((farm) => farm.cropIds ?? [])));
  const shocksExperienced = parseJsonArray(f.shocksExperienced ?? f.profile?.shocksExperienced);

  const profile = {
    ...f,
    ...(f.profile || {}),
    id,
    userId: id,
    farms,
    crops,
    cropIds,
    shocksExperienced,
  };

  const status = (f.status || (f.verificationStatus === "APPROVED" ? "Active" : "Active")) as FarmerStatus;

  return {
    id,
    userId: id,
    firstName: f.firstName ?? f.first_name ?? "",
    lastName: f.lastName ?? f.last_name ?? "",
    email: f.email ?? "",
    phone: f.phone ?? "",
    address: primary.location ?? f.location ?? f.address ?? "",
    lga: primary.lga ?? f.lga ?? f.profile?.lga ?? "",
    state: primary.state ?? f.state ?? f.profile?.state ?? "",
    location: primary.location ?? f.location ?? "",
    farmSize: primary.farmSize ?? f.farmSize ?? f.farm_size ?? f.profile?.farmSize,
    farms,
    vulnerabilityScore: f.vulnerabilityScore ?? f.vulnerability_score ?? f.profile?.vulnerabilityScore ?? 0,
    verificationStatus: f.verificationStatus ?? f.verification_status ?? f.profile?.verificationStatus ?? "PENDING",
    status,
    crops,
    profilePicture: f.profilePicture ?? f.profile_picture ?? f.profile?.profilePicture ?? "/images/default-avatar.png",
    profile,
  } as unknown as Farmer;
}

export interface FarmerFilterParams extends PaginationQueryParams {
  lga?: string;
  verificationStatus?: string;
  minRiskScore?: number;
  isHighRisk?: boolean;
  createdBy?: string;
}

export class FarmerService {
  constructor(private httpClient: HttpClient) {}

  async getFarmerPaginations(
    params: FarmerFilterParams = { page: 1, limit: 10 },
  ): Promise<{ data: Farmer[]; meta: Pagination }> {
    try {
      const query = new URLSearchParams();
      if (params.page) query.append("page", params.page.toString());
      if (params.limit) query.append("limit", params.limit.toString());
      if (params.lga) query.append("lga", params.lga);
      if (params.verificationStatus && params.verificationStatus !== "ALL_FARMERS" && params.verificationStatus !== "all") {
        query.append("verificationStatus", params.verificationStatus);
      }
      if (params.isHighRisk || (params.minRiskScore != null && params.minRiskScore > 0)) {
        query.append("minRiskScore", String(params.minRiskScore ?? 50.0));
      }
      if (params.createdBy) {
        query.append("createdBy", params.createdBy);
      }

      const queryString = query.toString() ? `?${query.toString()}` : "";
      const res = await this.httpClient.get<any>(`/farmers/pagination${queryString}`);

      const payload = res.data?.data ?? res.data ?? {};
      const rawList = Array.isArray(payload) ? payload : (payload?.data ?? []);
      const page = payload?.page ?? params.page ?? 1;
      const limit = payload?.limit ?? params.limit ?? 10;
      const total = payload?.total ?? rawList.length;
      const totalPages = limit > 0 ? Math.ceil(total / limit) : 1;

      const data = rawList.map((f: any) => normalizeFarmer(f));

      return {
        data,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async addFarmer(farmer: CreateFarmerPayload): Promise<any> {
    try {
      // CreateFarmerPayload looks like RegisterUserRequest, so we send it directly to UsersApi
      const response = await this.httpClient.post<ApiResponse<any>>(
        "/admin-dashboard/users",
        farmer,
      );
      return response.data.data;
    } catch (error:any) {
      throw ErrorHandler.handle(error);
    }
  }

  // No model name/alias: the ML service has one model now and ignores both. The backend still
  // accepts the fields, so dropping them from the body is backward compatible.
  async runPrediction(farmerId: string): Promise<any> {
    try {
      const response = await this.httpClient.post<ApiResponse<any>>(
        `/ml/farmers/${farmerId}/predict`,
        {}
      );
      // Backend returns ApiResponse{ data: { jobId, status } }. The caller reads `res.jobId`, so
      // return the inner payload (was returning the whole envelope → jobId was always undefined).
      return response.data?.data ?? response.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * One farmer's past assessments, newest first. Admin-only server-side (Authz.ML_HISTORY_READ),
   * so a non-admin caller gets a 403 rather than an empty list — the panel keys off that.
   *
   * `page` is 0-based here because the backend's PagedResponse is; the farmer list endpoint above
   * is 1-based. They genuinely differ, so this does not quietly "normalise" one into the other.
   */
  async getPredictionHistory(
    farmerId: string,
    params: { page?: number; limit?: number; riskBand?: string; taskType?: string } = {},
  ): Promise<{ data: any[]; page: number; limit: number; total: number }> {
    try {
      const query = new URLSearchParams();
      query.append("page", String(params.page ?? 0));
      query.append("limit", String(params.limit ?? 10));
      if (params.riskBand) query.append("riskBand", params.riskBand);
      if (params.taskType) query.append("taskType", params.taskType);

      const res = await this.httpClient.get<ApiResponse<any>>(
        `/ml/farmers/${farmerId}/predictions?${query.toString()}`,
      );
      const payload = res.data?.data ?? res.data ?? {};
      return {
        data: Array.isArray(payload?.data) ? payload.data : [],
        page: payload?.page ?? 0,
        limit: payload?.limit ?? 10,
        total: payload?.total ?? 0,
      };
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async getPredictionStatus(jobId: string): Promise<any> {
    try {
      const response = await this.httpClient.get<ApiResponse<any>>(
        `/ml/predictions/status/${jobId}`
      );
      return response.data?.data ?? response.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
