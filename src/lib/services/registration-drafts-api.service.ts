import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse } from "@/types";

/** A draft as the server returns it. `payload` is the JSON string the form last saved. */
export interface RegistrationDraft {
  id: string;
  payload: string;
  currentStep: number;
  version: number;
  updatedAt: string;
  expiresAt: string;
}

/** A row in the drafts list. No payload — the list exists to choose between drafts. */
export interface RegistrationDraftSummary {
  id: string;
  label: string;
  currentStep: number;
  updatedAt: string;
  expiresAt: string;
}

/**
 * Thrown when the server refuses a save because someone else's copy is newer — another tab, or the
 * same person on another device. Carries the server's version so the caller can offer it rather
 * than guessing.
 */
export class DraftConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DraftConflictError";
  }
}

/**
 * Unfinished farmer registrations.
 *
 * Its own service rather than more methods on DashboardApiService: a draft belongs to the person
 * who started it, and every route here is scoped by the caller's token rather than by the admin
 * dashboard's tenant-wide reads.
 */
export class RegistrationDraftsApiService {
  private static readonly BASE = "/admin-dashboard/registration-drafts";

  constructor(private readonly httpClient: HttpClient) {}

  async create(payload: unknown, currentStep: number): Promise<RegistrationDraft> {
    try {
      const res = await this.httpClient.post<ApiResponse<RegistrationDraft, unknown>>(
        RegistrationDraftsApiService.BASE,
        { payload, currentStep },
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * Autosave. [version] is the one this client believes it holds; the server refuses the write if
   * anything newer exists, so a second tab can never silently overwrite this one's work.
   */
  async save(
    id: string,
    payload: unknown,
    currentStep: number,
    version: number,
  ): Promise<RegistrationDraft> {
    try {
      const res = await this.httpClient.put<ApiResponse<RegistrationDraft, unknown>>(
        `${RegistrationDraftsApiService.BASE}/${id}`,
        { payload, currentStep, version },
      );
      return res.data.data;
    } catch (error: any) {
      const handled: any = ErrorHandler.handle(error);
      // 409 is not a failure to report as one: the work is safe, another copy is simply newer.
      // Typed so the caller can offer that copy instead of showing a generic error.
      //
      // Checked on the handled error as well as the raw one: ErrorHandler maps an HttpError to an
      // ApiError that carries `status`, and which of the two arrives here depends on where the
      // request failed.
      if (handled?.status === 409 || error?.status === 409 || error?.response?.status === 409) {
        throw new DraftConflictError(handled?.message || "This draft was changed elsewhere");
      }
      throw handled;
    }
  }

  async list(): Promise<RegistrationDraftSummary[]> {
    try {
      const res = await this.httpClient.get<ApiResponse<RegistrationDraftSummary[], unknown>>(
        RegistrationDraftsApiService.BASE,
      );
      return res.data.data ?? [];
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async get(id: string): Promise<RegistrationDraft> {
    try {
      const res = await this.httpClient.get<ApiResponse<RegistrationDraft, unknown>>(
        `${RegistrationDraftsApiService.BASE}/${id}`,
      );
      return res.data.data;
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }

  async discard(id: string): Promise<void> {
    try {
      await this.httpClient.delete<ApiResponse<null, unknown>>(
        `${RegistrationDraftsApiService.BASE}/${id}`,
      );
    } catch (error: any) {
      throw ErrorHandler.handle(error);
    }
  }
}
