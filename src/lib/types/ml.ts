/**
 * The ML service's prediction payload, mirrored from the FastAPI response schema.
 *
 * This type exists because the payload was previously read as `any` through the pipeline's generic,
 * so a field read at the wrong nesting level — `result.ndvi` instead of
 * `result.spatiotemporal_indices.ndvi` — rendered an em-dash forever instead of failing. Optional
 * chaining hides that class of bug completely. Typing the boundary is the only thing that catches it.
 *
 * Risk is composed, not predicted: `Risk = Hazard × Exposure × Vulnerability`. Each term is
 * separately computed, so the UI can tell an agent *which* hazard drives a score, not just how high
 * it is.
 */

/** The hazard terms that carry a magnitude. `MlHazard` has exactly these numeric keys. */
export type HazardKey = 'drought' | 'disease' | 'heat' | 'vegetation';

/**
 * Which hazard drives the assessment. Replaces the old free-text `disease_type`.
 * `none` is reported when every term is negligible, so it is a valid dominant but not a magnitude.
 */
export type DominantHazard = HazardKey | 'none';

export type RiskLevel = 'NORMAL' | 'WATCH' | 'ELEVATED' | 'CRITICAL';

export interface MlHazard {
  /** Each 0–1. `combined` is a noisy-OR, so independent hazards compound rather than max out. */
  drought?: number;
  disease?: number;
  heat?: number;
  /** The learned model's contribution — one hazard among several, not the score itself. */
  vegetation?: number;
  combined?: number;
  dominant?: DominantHazard;
}

export interface MlVulnerability {
  score?: number;
  coping_capacity?: number;
  /** Named, actionable coping gaps — e.g. `has_irrigation`, `received_credit`. */
  gaps?: string[];
}

export interface MlRiskAssessment {
  risk_score?: number;
  /** What a triage queue should sort by: value at risk × loss rate. */
  expected_loss_usd?: number;
  value_at_risk_usd?: number;
  hazard?: MlHazard;
  vulnerability?: MlVulnerability;
}

export interface MlCropHealth {
  /** 0–100 composite of the three sub-scores below. */
  score?: number;
  vigour?: number;
  moisture?: number;
  anomaly?: number;
  status?: string;
}

export interface MlInference {
  risk_level?: RiskLevel;
  dominant_hazard?: DominantHazard;
  probability?: number;
  primary_drivers?: string[];
  /** False when no cloud-free satellite scene existed and the assessment is physics-only. */
  model_contributed?: boolean;
}

export interface MlSpectralIndices {
  ndvi?: number;
  /** The B08/B11 formula, i.e. NDMI — canopy water content. Named `ndwi` on the wire. */
  ndwi?: number;
  evi?: number;
  /** Vegetation Condition Index, 0–100: today's greenness within this field's own history. */
  vci?: number;
  canopy_stress_status?: string;
  source?: 'sentinel-2' | 'unavailable' | 'modelled';
  sensing_date?: string | null;
}

export interface MlMicroclimate {
  water_satisfaction_30d?: number;
  water_deficit_30d_mm?: number;
  longest_dry_spell_days?: number;
  rainfall_anomaly_30d_mm?: number;
  heat_stress_days?: number;
  /** Accumulated blight severity against the published spray threshold of 18. */
  cumulative_dsv?: number;
  spray_threshold_reached?: boolean;
  gdd_since_onset?: number;
}

export interface MlPredictionResult {
  field_id?: string;
  /** Handle for the ML service's audit row — send it back when reporting what an agent found. */
  prediction_id?: number | null;
  model_version?: string;
  feature_source?: 'precomputed' | 'live';
  features_computed_at?: string | null;
  crop_type?: string;
  /** Derived from thermal time since the rainy-season onset, not a fixed string. */
  phenology_stage?: string;
  prediction?: number;
  priority_label?: string;
  /** Expected loss *rate*, 0–100. Comparable across farms of any size. */
  risk_score_percent?: number;
  probabilities?: { low?: number; medium?: number; high?: number };
  top_risk_factors?: string[];
  inference?: MlInference;
  risk_assessment?: MlRiskAssessment;
  /** Null when no cloud-free Sentinel-2 scene was available. */
  crop_health?: MlCropHealth | null;
  spatiotemporal_indices?: MlSpectralIndices;
  microclimate_metrics?: MlMicroclimate;
  recommended_action?: string;
  created_at?: string;
  /** Present only on a circuit-breaker fallback from the backend. */
  status?: string;
}

/** Display label for a hazard key. The wire values are lowercase identifiers. */
export const HAZARD_LABELS: Record<DominantHazard, string> = {
  drought: 'Water stress',
  disease: 'Disease pressure',
  heat: 'Heat stress',
  vegetation: 'Canopy decline',
  none: 'No dominant hazard',
};

/** Human phrasing for a coping gap, so the UI never shows a raw column name. */
export const COPING_GAP_LABELS: Record<string, string> = {
  has_irrigation: 'No irrigation',
  has_extension_access: 'No extension visits',
  received_credit: 'No credit access',
  used_fertilizer: 'No fertiliser applied',
  crop_diversity: 'Low crop diversity',
  asset_score: 'Few productive assets',
  market_access: 'Poor market access',
};
