import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Linking } from "react-native";

// ─── Types ───────────────────────────────────────────────────────────────

interface PayeeData {
  type?: string;
  contactName?: string;
  ownerName?: string;
  businessName?: string;
  mobileNumber?: string;
  email?: string;
  address?: string;
  [key: string]: any;
}

interface InformationCardProps {
  showPayablesPartyCards?: boolean;
  collectorInfoName: string;
  giverInfoName: string;
  gstinValue: string;
  giverInfoContact?: string;
  giverInfoAddress: string;
  totalAmount: string;
  numCheques: number;
  depositDatesText: string;
  pickupDate?: string;
  pickupSlot?: string;
  payeeData?: PayeeData;
  collectorType?: "business" | "individual";
  collectorLegalName?: string;
  collectorTradeName?: string;
  collectorPhone?: string;
  collectorCregoId?: string;
  collectorGstinValue?: string;
  collectorAadharNumber?: string;
  giverType?: "business" | "individual";
  giverLegalName?: string;
  giverTradeName?: string;
  giverPhone?: string;
  giverCregoId?: string;
  giverAadharNumber?: string;
  isLoadingDetails?: boolean;
}

// ─── Design tokens (match web) ──────────────────────────────────────────

const GREEN = "#22c55e";
const DARK = "#0f172a";
const LABEL_COLOR = "#64748b";
const BORDER = "#e2e8f0";

// ─── Helpers ─────────────────────────────────────────────────────────────

function maskAadhar(aadhar?: string | null): string {
  if (!aadhar || aadhar === "Not available" || String(aadhar).trim() === "") {
    return "Not available";
  }
  const trimmed = String(aadhar).trim().toUpperCase();
  if (trimmed.length <= 3) return trimmed;
  return "*".repeat(trimmed.length - 3) + trimmed.slice(-3);
}

function formatPickupDateDisplay(value?: string): string {
  if (!value || value === "Not scheduled") return "Not scheduled";
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

const STATE_PATTERN =
  /(Andhra Pradesh|Telangana|Karnataka|Maharashtra|Tamil Nadu|Gujarat|Rajasthan|Uttar Pradesh|Bihar|Madhya Pradesh|West Bengal|Punjab|Haryana|Odisha|Kerala|Jharkhand|Assam)/i;

function formatAddressDisplay(address?: string): { main: string; state: string; pincode: string } {
  if (!address || address === "Not available") {
    return { main: "Not available", state: "", pincode: "" };
  }
  const addressStr = String(address).trim();
  const pincodeMatch = addressStr.match(/\b(\d{6})\b/);
  const pincode = pincodeMatch ? pincodeMatch[1] : "";
  const stateMatch = addressStr.match(STATE_PATTERN);
  const state = stateMatch ? stateMatch[1] : "";

  let mainAddress = addressStr;
  if (state) mainAddress = mainAddress.replace(new RegExp(state, "i"), "").trim();
  if (pincode) mainAddress = mainAddress.replace(pincode, "").trim();
  mainAddress = mainAddress.replace(/,?\s*\d+\.\d+/g, "").trim();
  mainAddress = mainAddress.replace(/,?\s*(Building|Bldg|B\d+|House|Apt|Apartment)\s*$/i, "").trim();
  mainAddress = mainAddress.replace(/[,.\s]+$/, "").trim();

  return { main: mainAddress || "Not available", state, pincode };
}

function resolveDisplayName(payeeData: PayeeData | undefined, fallback: string): string {
  if (payeeData?.type === "individual" && payeeData?.contactName) return payeeData.contactName;
  if (payeeData?.businessName && payeeData.businessName !== "Individual Account") {
    return payeeData.businessName;
  }
  return fallback;
}

// ─── Small building blocks ──────────────────────────────────────────────

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

function SummaryTile({ icon, label, value }: { icon: string; label: string; value: React.ReactNode }) {
  return (
    <View style={styles.summaryTile}>
      <View style={styles.summaryIconWrap}>
        <Text style={{ fontSize: 15 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Text style={styles.summaryValue}>{value}</Text>
      </View>
    </View>
  );
}

function SummaryBar({
  totalAmount,
  numCheques,
  depositDatesText,
  pickupDate,
}: {
  totalAmount: string;
  numCheques: number;
  depositDatesText: string;
  pickupDate?: string;
}) {
  return (
    <View style={styles.summaryBar}>
      <View style={styles.summaryRow}>
        <SummaryTile icon="₹" label="Total Payable Amount" value={totalAmount || "Not available"} />
        <SummaryTile
          icon="🧾"
          label="Total Cheques"
          value={`${String(numCheques).padStart(2, "0")} Cheques`}
        />
      </View>
      <View style={styles.summaryRow}>
        <SummaryTile icon="📍" label="Pickup Date" value={formatPickupDateDisplay(pickupDate)} />
        <SummaryTile icon="📅" label="Deposit Dates" value={depositDatesText || "Not scheduled"} />
      </View>
    </View>
  );
}

function AddressDisplay({ address, onOpenMaps }: { address: string; onOpenMaps: () => void }) {
  const { main, state, pincode } = formatAddressDisplay(address);
  return (
    <View style={styles.addressBlock}>
      <View style={styles.partyTitleRow}>
        <View style={styles.partyIconWrap}>
          <Text style={{ fontSize: 14 }}>📍</Text>
        </View>
        <Text style={styles.partyTitle}>Pickup Address</Text>
      </View>

      {main !== "Not available" && (
        <View style={styles.fieldRow}>
          <Text style={styles.addressFieldLabel}>Address</Text>
          <Text style={styles.addressFieldValue}>{main}</Text>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 20, marginBottom: 4 }}>
        {!!state && (
          <View style={{ flex: 1 }}>
            <Text style={styles.addressFieldLabel}>State</Text>
            <Text style={styles.addressFieldValue}>{state}</Text>
          </View>
        )}
        {!!pincode && (
          <View style={{ flex: 1 }}>
            <Text style={styles.addressFieldLabel}>Pincode</Text>
            <Text style={styles.addressFieldValue}>{pincode}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.mapBtn} onPress={onOpenMaps}>
        <Text style={styles.mapBtnText}>⇗  Open in Maps</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Party cards (Giver + Collector), side by side with connector ──────

function PartyCards(props: {
  collectorInfoName: string;
  giverInfoName: string;
  gstinValue: string;
  collectorType: "business" | "individual";
  collectorLegalName: string;
  collectorTradeName: string;
  collectorPhone: string;
  collectorCregoId: string;
  collectorGstinValue: string;
  collectorAadharNumber?: string;
  giverType: "business" | "individual";
  giverLegalName: string;
  giverTradeName: string;
  giverPhone: string;
  giverCregoId: string;
  giverAadharNumber?: string;
}) {
  const {
    collectorInfoName,
    giverInfoName,
    gstinValue,
    collectorType,
    collectorLegalName,
    collectorTradeName,
    collectorPhone,
    collectorCregoId,
    collectorGstinValue,
    collectorAadharNumber,
    giverType,
    giverLegalName,
    giverTradeName,
    giverPhone,
    giverCregoId,
    giverAadharNumber,
  } = props;

  const isCollectorGstinAvailable =
    collectorGstinValue && collectorGstinValue !== "Not available" && collectorGstinValue.trim() !== "";

  return (
    <>
      <View style={styles.partyGrid}>
        {/* Giver card */}
        <View style={[styles.partyCard, { flex: 1 }]}>
          <View style={styles.partyTitleRow}>
            <View style={styles.partyIconWrap}>
              <Text style={{ fontSize: 14 }}>🏢</Text>
            </View>
            <Text style={styles.partyTitle} numberOfLines={1}>
              Giver Info
            </Text>
          </View>

          {giverType === "business" ? (
            <>
              <Field label="Legal Name" value={String(giverLegalName).toUpperCase()} />
              {!!giverTradeName?.trim() && (
                <Field label="Trade Name" value={String(giverTradeName).toUpperCase()} />
              )}
              <Field label="GSTIN Number" value={String(gstinValue).toUpperCase()} />
              <Field label="Mobile Number" value={giverPhone} />
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Crego ID</Text>
                <Text style={styles.fieldValueGreen}>{giverCregoId || "Not available"}</Text>
              </View>
            </>
          ) : (
            <>
              <Field label="Name" value={String(giverLegalName || giverInfoName).toUpperCase()} />
              <Field label="Mobile Number" value={giverPhone} />
              <Field label="Aadhar Number" value={maskAadhar(giverAadharNumber)} />
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Crego ID</Text>
                <Text style={styles.fieldValueGreen}>{giverCregoId || "Not available"}</Text>
              </View>
            </>
          )}
        </View>

        {/* Arrow connector */}
        <View style={styles.connectorCol}>
          <View style={styles.connectorCircle}>
            <Text style={styles.connectorArrow}>→</Text>
          </View>
        </View>

        {/* Collector card */}
        <View style={[styles.partyCard, { flex: 1 }]}>
          <View style={styles.partyTitleRow}>
            <View style={styles.partyIconWrap}>
              <Text style={{ fontSize: 14 }}>👤</Text>
            </View>
            <Text style={styles.partyTitle} numberOfLines={1}>
              Collector Info
            </Text>
          </View>

          {collectorType === "business" ? (
            <>
              <Field label="Legal Name" value={String(collectorLegalName).toUpperCase()} />
              {!!collectorTradeName?.trim() && (
                <Field label="Trade Name" value={String(collectorTradeName).toUpperCase()} />
              )}
              <Field
                label="GSTIN Number"
                value={String(isCollectorGstinAvailable ? collectorGstinValue : "Not available").toUpperCase()}
              />
              <Field label="Mobile Number" value={collectorPhone} />
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Crego ID</Text>
                <Text style={styles.fieldValueGreen}>{collectorCregoId || "Not available"}</Text>
              </View>
            </>
          ) : (
            <>
              <Field label="Name" value={String(collectorLegalName || collectorInfoName).toUpperCase()} />
              <Field label="Mobile Number" value={collectorPhone} />
              <Field label="Aadhar Number" value={maskAadhar(collectorAadharNumber)} />
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Crego ID</Text>
                <Text style={styles.fieldValueGreen}>{collectorCregoId || "Not available"}</Text>
              </View>
            </>
          )}
        </View>
      </View>
    </>
  );
}

// ─── Main export ─────────────────────────────────────────────────────────

export default function InformationCard({
  showPayablesPartyCards = true,
  collectorInfoName,
  giverInfoName,
  gstinValue,
  giverInfoAddress,
  totalAmount,
  numCheques,
  depositDatesText,
  pickupDate,
  payeeData,
  collectorType = "business",
  collectorLegalName = "",
  collectorTradeName = "",
  collectorPhone = "",
  collectorCregoId = "",
  collectorGstinValue = "",
  collectorAadharNumber = "",
  giverType = "business",
  giverLegalName = "",
  giverTradeName = "",
  giverPhone = "",
  giverCregoId = "",
  giverAadharNumber = "",
}: InformationCardProps) {
  const resolvedGiverName = resolveDisplayName(payeeData, giverInfoName);

  const handleOpenMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(giverInfoAddress)}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.wrapper}>
      <SummaryBar
        totalAmount={totalAmount}
        numCheques={numCheques}
        depositDatesText={depositDatesText}
        pickupDate={pickupDate}
      />

      <View style={styles.body}>
        {showPayablesPartyCards ? (
          <PartyCards
            collectorInfoName={collectorInfoName}
            giverInfoName={resolvedGiverName}
            gstinValue={gstinValue}
            collectorType={collectorType}
            collectorLegalName={collectorLegalName}
            collectorTradeName={collectorTradeName}
            collectorPhone={collectorPhone}
            collectorCregoId={collectorCregoId}
            collectorGstinValue={collectorGstinValue}
            collectorAadharNumber={collectorAadharNumber}
            giverType={giverType}
            giverLegalName={giverLegalName}
            giverTradeName={giverTradeName}
            giverPhone={giverPhone}
            giverCregoId={giverCregoId}
            giverAadharNumber={giverAadharNumber}
          />
        ) : (
          <View style={styles.partyCard}>
            <Field label="Name" value={resolvedGiverName.toUpperCase()} />
            <Field
              label="Owner Name"
              value={(payeeData?.contactName || payeeData?.ownerName || "Not available").toUpperCase()}
            />
            <Field label="GSTIN Number" value={String(gstinValue).toUpperCase()} />
          </View>
        )}

        <AddressDisplay address={giverInfoAddress} onOpenMaps={handleOpenMaps} />
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: BORDER,
  },

  summaryBar: { borderBottomWidth: 1, borderBottomColor: BORDER },
  summaryRow: { flexDirection: "row" },
  summaryTile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRightWidth: 1,
    borderRightColor: BORDER,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  summaryIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryLabel: { fontSize: 9.5, color: LABEL_COLOR, fontWeight: "500", marginBottom: 2 },
  summaryValue: { fontSize: 12.5, fontWeight: "700", color: DARK },

  body: { padding: 14 },

  partyGrid: { flexDirection: "row", alignItems: "stretch", gap: 6, marginBottom: 14 },
  partyCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderLeftWidth: 3,
    borderLeftColor: GREEN,
    borderRadius: 10,
    padding: 10,
  },
  partyTitleRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  partyIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
  },
  partyTitle: { fontSize: 12.5, fontWeight: "800", color: DARK, flexShrink: 1 },

  connectorCol: { width: 32, alignItems: "center", justifyContent: "center" },
  connectorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  connectorArrow: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },

  fieldRow: { marginBottom: 8 },
  fieldLabel: { fontSize: 9.5, color: LABEL_COLOR, fontWeight: "500", marginBottom: 1 },
  fieldValue: { fontSize: 11.5, fontWeight: "700", color: DARK },
  fieldValueGreen: { fontSize: 11.5, fontWeight: "800", color: GREEN, letterSpacing: 0.3 },

  addressBlock: {
    borderWidth: 1,
    borderColor: BORDER,
    borderLeftWidth: 3,
    borderLeftColor: GREEN,
    borderRadius: 10,
    padding: 12,
  },
  addressFieldLabel: { fontSize: 9.5, color: LABEL_COLOR, fontWeight: "500", marginBottom: 2 },
  addressFieldValue: { fontSize: 11.5, fontWeight: "700", color: DARK },
  mapBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  mapBtnText: { fontSize: 11.5, fontWeight: "600", color: "#1d4ed8" },
});