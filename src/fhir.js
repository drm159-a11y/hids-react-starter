const HAPI_BASE_URL = "https://hapi.fhir.org/baseR4";

export async function fetchTestPatient() {
  const result = await fetch(`${HAPI_BASE_URL}/Patient/MOCK-P001`, {
    method: "GET",
    headers: {
      Accept: "application/fhir+json",
    },
  });
  const rawResponse = await result.text();

  return {
    ok: result.ok,
    status: `${result.status} ${result.statusText}`.trim(),
    rawResponse,
  };
}

export async function fetchTestPatientLastPeriodObservation() {
  const result = await fetch(
    `${HAPI_BASE_URL}/Observation/MOCK-P001-preg-lmp`,
    {
      method: "GET",
      headers: {
        Accept: "application/fhir+json",
      },
    },
  );
  const rawResponse = await result.text();

  return {
    ok: result.ok,
    rawResponse,
  };
}
