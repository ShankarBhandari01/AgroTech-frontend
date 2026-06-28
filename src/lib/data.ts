/**
 * Mock data for demonstration
 * In production, this would be fetched from the API
 */

export const regions = [
  {
    id: "r1",
    name: "Region 1",
    district: "District A",
    coordinates: { lat: 20.5937, lng: 78.9629 },
    area_hectares: 15000,
    farmers_count: 450,
  },
  {
    id: "r2",
    name: "Region 2",
    district: "District B",
    coordinates: { lat: 22.3193, lng: 79.1005 },
    area_hectares: 18000,
    farmers_count: 520,
  },
  {
    id: "r3",
    name: "Region 3",
    district: "District C",
    coordinates: { lat: 23.1815, lng: 79.9864 },
    area_hectares: 12000,
    farmers_count: 380,
  },
];

export const alerts = [
  {
    id: "1",
    region_id: "r1",
    region_name: "Region 1",
    title: "High Temperature Alert",
    description: "Temperature exceeding safe limits for wheat cultivation",
    level: "high" as const,
    type: "irrigation" as const,
    status: "active" as const,
    crop: "wheat" as const,
    issued_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    risk_score: 75,
    affected_farmers: 12,
    affected_hectares: 450,
  },
  {
    id: "2",
    region_id: "r2",
    region_name: "Region 2",
    title: "Low Soil Moisture",
    description: "Critical soil moisture levels detected",
    level: "critical" as const,
    type: "irrigation" as const,
    status: "active" as const,
    crop: "maize" as const,
    issued_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    risk_score: 85,
    affected_farmers: 25,
    affected_hectares: 800,
  },
  {
    id: "3",
    region_id: "r3",
    region_name: "Region 3",
    title: "Pest Infestation Risk",
    description: "Armyworm population detected in crop fields",
    level: "medium" as const,
    type: "pest_control" as const,
    status: "active" as const,
    crop: "maize" as const,
    issued_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    risk_score: 60,
    affected_farmers: 18,
    affected_hectares: 550,
  },
];

export const interventions = [
  {
    id: "1",
    alert_id: "1",
    worker_id: "w1",
    worker_name: "John Doe",
    region_name: "Region 1",
    type: "irrigation" as const,
    status: "in_progress" as const,
    scheduled_date: new Date().toISOString(),
    notes: "Irrigation system setup in progress",
  },
  {
    id: "2",
    alert_id: "2",
    worker_id: "w2",
    worker_name: "Jane Smith",
    region_name: "Region 2",
    type: "pest_control" as const,
    status: "completed" as const,
    scheduled_date: new Date(
      Date.now() - 2 * 24 * 60 * 60 * 1000,
    ).toISOString(),
    notes: "Pest control measures applied successfully",
    outcome: "Pest population reduced by 70%",
  },
];

export const extensionWorkers = [
  {
    id: "1",
    name: "John Doe",
    region_id: "r1",
    phone: "+1234567890",
    email: "john@example.com",
    active_cases: 5,
    specialty: ["irrigation", "pest_control"] as const,
  },
  {
    id: "2",
    name: "Shankar Doe",
    region_id: "r1",
    phone: "+1234567890",
    email: "Shankar@example.com",
    active_cases: 5,
    specialty: ["irrigation", "pest_control"] as const,
  },
];
