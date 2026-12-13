import { useState } from "react";
import {
  fetchTestPatient,
  fetchTestPatientLastPeriodObservation,
} from "./fhir.js";

// Starting point. If you can read the page this produces, your environment works.
// Ask Copilot to build from here.
export default function App() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [response, setResponse] = useState("");
  const [patient, setPatient] = useState(null);
  const [error, setError] = useState("");
  const [lastPeriodDate, setLastPeriodDate] = useState("");
  const [lastPeriodError, setLastPeriodError] = useState("");
  const [lastPeriodLoading, setLastPeriodLoading] = useState(false);

  async function loadLastPeriodDate(patientId) {
    setLastPeriodLoading(true);
    setLastPeriodDate("");
    setLastPeriodError("");

    try {
      if (!patientId) {
        setLastPeriodError("We couldn't verify which patient's chart to check.");
        return;
      }

      const { ok, rawResponse } =
        await fetchTestPatientLastPeriodObservation();
      if (!ok) {
        setLastPeriodError(
          "We couldn't load the last period start date from the chart because the server returned an error.",
        );
        return;
      }

      let observation;
      try {
        observation = JSON.parse(rawResponse);
      } catch {
        setLastPeriodError(
          "We couldn't read the last period information returned by the server.",
        );
        return;
      }

      if (observation.resourceType !== "Observation") {
        setLastPeriodError(
          "The server response wasn't a last period observation.",
        );
        return;
      }

      if (observation.subject?.reference !== `Patient/${patientId}`) {
        setLastPeriodError(
          "This observation doesn't match the loaded patient, so we can't show its date.",
        );
        return;
      }

      const hasLoincCode = observation.code?.coding?.some(
        (coding) =>
          coding.system === "http://loinc.org" && coding.code === "8665-2",
      );
      if (!hasLoincCode) {
        setLastPeriodError(
          "This observation isn't coded as a last period start date, so we can't show it.",
        );
        return;
      }

      if (
        typeof observation.valueDateTime !== "string" ||
        !observation.valueDateTime.trim()
      ) {
        setLastPeriodError(
          "No last period start date is recorded in this chart.",
        );
        return;
      }

      setLastPeriodDate(observation.valueDateTime);
    } catch {
      setLastPeriodError(
        "We couldn't load the last period start date. Please check your connection and try again.",
      );
    } finally {
      setLastPeriodLoading(false);
    }
  }

  async function loadTestPatient() {
    setLoading(true);
    setStatus("");
    setResponse("");
    setPatient(null);
    setError("");
    setLastPeriodDate("");
    setLastPeriodError("");
    setLastPeriodLoading(false);

    try {
      const { ok, status: responseStatus, rawResponse } =
        await fetchTestPatient();
      setStatus(responseStatus);
      setResponse(rawResponse);

      if (!ok) {
        setError("The server returned an error while loading the test patient.");
        return;
      }

      try {
        const data = JSON.parse(rawResponse);
        if (data.resourceType !== "Patient") {
          setError("We received a response, but couldn't read the patient details.");
          return;
        }

        const names = Array.isArray(data.name) ? data.name : [];
        const patientName = names.find(
          (name) => name.text || name.given?.length || name.family,
        );
        const name =
          patientName?.text ||
          [
            ...(Array.isArray(patientName?.given) ? patientName.given : []),
            patientName?.family,
          ]
            .filter(Boolean)
            .join(" ");

        setPatient({
          name,
          gender: data.gender || "",
          birthDate: data.birthDate || "",
        });
        await loadLastPeriodDate(data.id);
      } catch {
        setError("We received a response, but couldn't read the patient details.");
      }
    } catch {
      setError(
        "We couldn't load a test patient. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Patient app starter</h1>
      <p>If you can read this, React is running. That is rung 1 of the ladder.</p>
      <button type="button" onClick={loadTestPatient} disabled={loading}>
        {loading ? "Loading..." : "Load a test patient"}
      </button>
      {patient && (
        <section className="patient-card" aria-labelledby="patient-details-title">
          <h2 id="patient-details-title">Patient details</h2>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{patient.name || "Not listed"}</dd>
            </div>
            <div>
              <dt>Gender</dt>
              <dd>{patient.gender || "Not listed"}</dd>
            </div>
            <div>
              <dt>Birth date</dt>
              <dd>{patient.birthDate || "Not listed"}</dd>
            </div>
          </dl>
        </section>
      )}
      <section
        className="patient-card"
        aria-labelledby="last-period-date-title"
        aria-live="polite"
      >
        <h2 id="last-period-date-title">
          Last period start date in your chart
        </h2>
        {lastPeriodLoading ? (
          <p>Loading the date from your chart...</p>
        ) : lastPeriodDate ? (
          <p>
            <time dateTime={lastPeriodDate}>{lastPeriodDate}</time>
          </p>
        ) : (
          <p>{lastPeriodError || "Load a test patient to check this chart."}</p>
        )}
      </section>
      {status && (
        <section aria-live="polite">
          <h2>HTTP status</h2>
          <p>{status}</p>
          <h2>Raw JSON response</h2>
          <pre>{response}</pre>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
