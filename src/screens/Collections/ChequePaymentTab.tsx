import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  DeviceEventEmitter,
  Image,
  Modal,
} from "react-native";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { axiosClient, setActiveAccount } from "../../api/axios";
import type { CollectionsBottomTabParamList } from "./CollectionsScreen";
import { COLORS } from "../../constants/colors";
import AddressFormModal from "../Profile/components/AddressFormModal";
import type { AddressRecord } from "../Profile/api/addressApi";

type PaymentType = "collect" | "give";
type ChequePaymentTabRouteProp = RouteProp<CollectionsBottomTabParamList, "Cheque Payments">;

interface Contact {
  id: string;
  name?: string;
  crego_id: string;
  cregoId?: string;
  usage_count?: number;
  usedCount?: number;
}

interface FeeStructure {
  cancel_fee: number;
  platform_fee: number;
  base_cheque_fee: number;
  additional_cheque_fee: number;
}

const DEFAULT_FEES: FeeStructure = {
  cancel_fee: 50,
  platform_fee: 5,
  base_cheque_fee: 130,
  additional_cheque_fee: 65,
};

const createEmptyCheque = () => ({
  amount: "",
  depositDate: "",
  invoice: "",
  chequeNo: "",
  ifscCode: "",
  accountNumber: "",
  imageUploaded: false,
  imageUri: "",
});

type ChequeRow = ReturnType<typeof createEmptyCheque>;

const pickText = (...values: unknown[]) =>
  values
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .find(Boolean) || "";

const formatAddress = (address: any) => {
  if (!address) return "";

  const directAddress = pickText(
    address.address,
    address.full_address,
    address.gst_adress,
    address.gst_address,
    address.business_location,
    address.Aadhaar?.address,
    address.aadhaar?.address
  );

  if (directAddress) return directAddress;

  const pin = address.pincode || address.pin_code || address.postal_code;
  const stateWithPin = address.state && pin ? `${address.state} - ${pin}` : address.state || pin;

  return [
    address.flat,
    address.address_line1,
    address.line1,
    address.street,
    address.area,
    address.address_line2,
    address.line2,
    address.city,
    stateWithPin,
  ]
    .filter(Boolean)
    .join(", ");
};

const formatBankLabel = (bank: any) => {
  const bankName = bank?.bank_name || bank?.bankName || bank?.name || "Bank";
  const accountNo = String(bank?.account_no || bank?.accountNo || bank?.account_number || bank?.maskedAccountNo || "");
  const suffix = accountNo ? accountNo.slice(-4) : "";
  return suffix ? `${bankName} - ${suffix}` : bankName;
};

const getBankId = (bank: any) => String(bank?.id || bank?.bank_account_id || bank?.account_id || bank?.account_no || "");

const getPartyDisplayName = (party: any) =>
  party?.legalName || party?.businessName || party?.tradeName || party?.contactName || "Party";

const maskAadhaar = (aadhaar: string) => {
  if (!aadhaar) return "";
  const clean = String(aadhaar).trim();
  if (clean.length <= 3) return clean;
  return `${"x".repeat(clean.length - 3)}${clean.slice(-3)}`;
};

const getApiErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const parseAmountValue = (value: string) => {
  const amount = Number(String(value || "").replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : 0;
};

const formatIndianNumber = (val: string): string => {
  const num = val.replace(/,/g, "");
  if (!num || isNaN(Number(num))) return val;
  const [intPart, decPart] = num.split(".");
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const formatted = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + (rest ? "," : "") + lastThree;
  return decPart !== undefined ? formatted + "." + decPart : formatted;
};

const numberToWords = (num: number): string => {
  if (num === 0) return "";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const toWords = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "") + " ";
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred " + toWords(n % 100);
    if (n < 100000) return toWords(Math.floor(n / 1000)) + "Thousand " + toWords(n % 1000);
    if (n < 10000000) return toWords(Math.floor(n / 100000)) + "Lakh " + toWords(n % 100000);
    return toWords(Math.floor(n / 10000000)) + "Crore " + toWords(n % 10000000);
  };
  return toWords(Math.floor(num)).trim() + " Rupees Only";
};

const toDateOnly = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatInputDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const getPickupDateBounds = () => {
  const now = new Date();
  const min = new Date(now);
  if (now.getHours() > 22 || (now.getHours() === 22 && now.getMinutes() >= 30)) {
    min.setDate(min.getDate() + 2);
  } else {
    min.setDate(min.getDate() + 1);
  }
  const max = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate());
  return { min: formatInputDate(min), max: formatInputDate(max) };
};

const formatDateForDisplay = (value: string) => {
  const date = toDateOnly(value);
  if (!date) return value;
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
};

const getDepositDateBounds = (pickupDate: string) => {
  const base = toDateOnly(pickupDate);
  if (!base) return { min: "", max: "" };
  const min = new Date(base);
  min.setDate(min.getDate() + 7);
  const max = new Date(base);
  max.setMonth(max.getMonth() + 6);
  return { min: formatInputDate(min), max: formatInputDate(max) };
};

const isWeekendOrHoliday = (value: string) => {
  const date = toDateOnly(value);
  if (!date) return false;
  const fixedNationalHolidays = new Set(["01-01", "01-26", "05-01", "08-15", "10-02", "12-25"]);
  const monthDay = value.slice(5, 10);
  return date.getDay() === 0 || date.getDay() === 6 || fixedNationalHolidays.has(monthDay);
};

const getCtmStatusText = (score: number, meta: any) => {
  const total = Number(meta?.total || 0);
  const minStableHistory = Number(meta?.minStableHistory || 10);
  if (total > 0 && total < minStableHistory) return "Building CREGO Score";
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Strong";
  if (score >= 60) return "Moderate";
  if (score >= 40) return "High Caution";
  if (score > 0) return "High Risk";
  return "No eligible cheques yet";
};

// Mirrors the web Step3Form's `isRowUnlocked` — each cheque row after the first
// stays locked until the previous row's required fields are complete. For
// "give" that also means a cheque image plus valid cheque number/IFSC/account.
const isChequeRowUnlocked = (
  index: number,
  pickupDate: string,
  chequesData: ChequeRow[],
  type: PaymentType
): boolean => {
  if (!pickupDate.trim()) return false;
  if (index === 0) return true;

  for (let i = 0; i < index; i++) {
    const amt = String(chequesData[i]?.amount || "").trim();
    const dt = String(chequesData[i]?.depositDate || "").trim();
    if (!amt || !dt) return false;

    if (type === "give") {
      const hasImage = Boolean(chequesData[i]?.imageUri || chequesData[i]?.imageUploaded);
      const chqNo = String(chequesData[i]?.chequeNo || "").trim();
      const ifsc = String(chequesData[i]?.ifscCode || "").trim().toUpperCase();
      const accountNo = String(chequesData[i]?.accountNumber || "").trim();
      if (
        !hasImage ||
        !/^\d{6}$/.test(chqNo) ||
        !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) ||
        !/^\d{6,18}$/.test(accountNo)
      ) {
        return false;
      }
    }
  }
  return true;
};

const validateStep3Fields = ({
  type,
  selectedBank,
  pickupDate,
  pickupAddress,
  isAuthorized,
  chequesData,
}: {
  type: PaymentType;
  selectedBank: string;
  pickupDate: string;
  pickupAddress: string;
  isAuthorized: boolean;
  chequesData: ChequeRow[];
}) => {
  if (!selectedBank) {
    return type === "collect" ? "Please select a deposit bank account." : "Please select a payee bank account.";
  }
  if (!pickupDate.trim()) return "Please enter a pickup date.";
  if (!toDateOnly(pickupDate)) return "Pickup date must use YYYY-MM-DD format.";

  const pickupBounds = getPickupDateBounds();
  if (pickupDate < pickupBounds.min) return `Pickup date cannot be before ${pickupBounds.min}.`;
  if (pickupDate > pickupBounds.max) return `Pickup date cannot be after ${pickupBounds.max}.`;
  if (isWeekendOrHoliday(pickupDate)) return "Pickup date cannot be a weekend or national holiday.";

  if (!pickupAddress.trim()) return "Please enter a pickup address.";
  if (!isAuthorized) return "Please check the authorization box to proceed.";

  const depositBounds = getDepositDateBounds(pickupDate);
  const seenChequeNumbers = new Set<string>();

  for (let i = 0; i < chequesData.length; i++) {
    const row = chequesData[i];
    const number = i + 1;
    const amount = parseAmountValue(row.amount);

    if (!row.amount.trim() || amount <= 0) return `Please enter a valid amount for Cheque #${number}.`;
    if (!row.depositDate.trim()) return `Please enter a deposit date for Cheque #${number}.`;
    if (!toDateOnly(row.depositDate)) return `Deposit date for Cheque #${number} must use YYYY-MM-DD format.`;
    if (row.depositDate < depositBounds.min) return `Deposit date for Cheque #${number} must be at least 7 days after pickup.`;
    if (row.depositDate > depositBounds.max) return `Deposit date for Cheque #${number} cannot be more than 6 months after pickup.`;
    if (i > 0 && chequesData[i - 1]?.depositDate && row.depositDate < chequesData[i - 1].depositDate) {
      return `Deposit date for Cheque #${number} cannot be before the previous cheque date.`;
    }

    if (type === "give") {
      const chequeNo = row.chequeNo.trim();
      const ifscCode = row.ifscCode.trim().toUpperCase();
      const accountNumber = row.accountNumber.trim();
      if (!row.imageUploaded && !row.imageUri) return `Please upload the cheque image for Cheque #${number}.`;
      if (!/^\d{6}$/.test(chequeNo)) return `Please enter a valid 6-digit cheque number for Cheque #${number}.`;
      if (seenChequeNumbers.has(chequeNo)) return `Cheque #${number} uses a duplicate cheque number.`;
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) return `Please enter a valid IFSC code for Cheque #${number}.`;
      if (!/^\d{6,18}$/.test(accountNumber)) return `Please enter a valid account number for Cheque #${number}.`;
      seenChequeNumbers.add(chequeNo);
    }
  }

  return "";
};

const THINGS_TO_REMEMBER = [
  {
    text: "Cheque deposit date cannot be ",
    highlight: "within 7 days of the pickup date.",
  },
  {
    text: "The cheque pickup request will be automatically cancelled if the other party doesn't approve the request ",
    highlight: "within 12 hours.",
  },
  {
    text: "Once approved, the user must ",
    highlight: "scan or take a clear picture of the cheque",
    after: " before the pickup date for the delivery team to arrive.",
  },
  {
    text: "Receiver must confirm ",
    highlight: "within 10 days",
    after: " whether the cheque is credited or bounced; otherwise, it will be auto-marked as cleared.",
  },
];

export default function ChequePaymentTab({ route }: { route?: ChequePaymentTabRouteProp }) {
  const navigation = useNavigation<any>();

  // Navigation / Workflow step: 1 (Search), 2 (Verify Party), 3 (Payment Details)
  const [step, setStep] = useState<number>(1);

  // Step 1 States
  const [type, setType] = useState<PaymentType>("collect");
  const [searchValue, setSearchValue] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [reminderExpanded, setReminderExpanded] = useState(true);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [isContactsLoading, setIsContactsLoading] = useState(false);
  const [isSearchingParty, setIsSearchingParty] = useState(false);

  // Step 3 States
  const [selectedBank, setSelectedBank] = useState("");
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [profileBanks, setProfileBanks] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>({});
  const [pickupAddress, setPickupAddress] = useState("");
  const [selectedParty, setSelectedParty] = useState<any>(null);
  const [multipleAccounts, setMultipleAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [fees, setFees] = useState<FeeStructure>(DEFAULT_FEES);
  const [initialLoadError, setInitialLoadError] = useState<string | null>(null);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const [openRowBankDropdown, setOpenRowBankDropdown] = useState<number | null>(null);
  const [pickupDate, setPickupDate] = useState("");
  const [chequeCount, setChequeCount] = useState(1);
  const [singleInvoice, setSingleInvoice] = useState<boolean>(false);
  const [chequesData, setChequesData] = useState<ChequeRow[]>([createEmptyCheque()]);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isCtmLoading, setIsCtmLoading] = useState(false);
  const [isCtmViewed, setIsCtmViewed] = useState(false);
  const [ctmAccessText, setCtmAccessText] = useState("");

  // Address management states (for "give" type — user's own addresses)
  const [savedAddresses, setSavedAddresses] = useState<AddressRecord[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | number | null>(null);
  const [accountId, setAccountId] = useState("");
  const [showAddressModal, setShowAddressModal] = useState(false);

  // Cheque image preview modal state
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Date picker state — either the pickup date or one cheque row's deposit date
  const [activeDatePicker, setActiveDatePicker] = useState<
    { type: "pickup" } | { type: "deposit"; index: number } | null
  >(null);
  const [tempPickedDate, setTempPickedDate] = useState<Date>(new Date());

  const requestedType = route?.params?.type;

  useEffect(() => {
    if (requestedType === "collect" || requestedType === "give") {
      setType(requestedType);
      setStep(1);
      setStep1Error(null);
      setSelectedParty(null);
      setSelectedAccount(null);
      setMultipleAccounts([]);
      setIsCtmViewed(false);
      setCtmAccessText("");
    }
  }, [requestedType]);

  useEffect(() => {
    let mounted = true;

    const loadDynamicData = async () => {
      setIsContactsLoading(true);
      setInitialLoadError(null);

      try {
        const [contactsRes, profileRes, feesRes] = await Promise.allSettled([
          axiosClient.get("/contacts?sortBy=-lastUsed"),
          axiosClient.get("/auth/profile"),
          axiosClient.get("/settings/fees"),
        ]);

        if (!mounted) return;

        if (contactsRes.status === "fulfilled" && contactsRes.value.data?.success) {
          setContacts(Array.isArray(contactsRes.value.data.data) ? contactsRes.value.data.data : []);
        }

        if (profileRes.status === "fulfilled") {
          const profileData = profileRes.value.data;
          const account = profileData?.accounts?.[0] || {};
          const user = account.user || profileData?.user || {};
          setCurrentUser(user);
          setProfileBanks(profileData?.banks || account.banks || []);
          const accId = String(account.id || user.account_id || "");
          setAccountId(accId);
          await setActiveAccount(
            accId,
            String(user.Crego_Id || account.crego_id || "")
          );

          const addresses: AddressRecord[] = account.addresses || [];
          setSavedAddresses(addresses);
          const defaultAddress = addresses.find((addr) => addr.is_default) || addresses[0];
          if (defaultAddress) {
            setSelectedAddressId(defaultAddress.id);
            setPickupAddress(formatAddress(defaultAddress));
          } else {
            setPickupAddress(formatAddress(user));
          }
        }

        if (feesRes.status === "fulfilled") {
          const feeData = feesRes.value.data?.data || feesRes.value.data;
          setFees({ ...DEFAULT_FEES, ...feeData });
        }

        const hasAnyFailure = [contactsRes, profileRes, feesRes].some((res) => res.status === "rejected");
        if (hasAnyFailure) {
          setInitialLoadError("Some saved details could not be loaded. You can still continue if required fields are available.");
        }
      } catch (error) {
        if (mounted) setInitialLoadError("Unable to load saved payment details. Please try again.");
      } finally {
        if (mounted) setIsContactsLoading(false);
      }
    };

    loadDynamicData();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const nextBanks = type === "give" ? selectedParty?.banks || [] : profileBanks;
    setBankAccounts(nextBanks);
    const primaryBank = nextBanks.find((bank: any) => bank.is_primary) || nextBanks[0];
    setSelectedBank(primaryBank ? getBankId(primaryBank) : "");
    setShowBankDropdown(false);
  }, [type, selectedParty, profileBanks]);

  const getDisplayAddresses = () => {
    const combined: Array<{ id: string | number; label: string; text: string; is_default: boolean }> = [];
    const targetUser = type === "collect" ? selectedParty : currentUser;
    const addrs = type === "collect" ? (selectedParty?.addresses || []) : savedAddresses;

    if (!targetUser) return combined;

    const originalText = formatAddress(targetUser);
    if (originalText) {
      const isBusiness = targetUser.type === "business" || targetUser.account_type === "business" || targetUser.Gstin || targetUser.gstin;
      const label = isBusiness 
        ? `${targetUser.legalName || targetUser.businessName || targetUser.tradeName || "Business"} Address`
        : "Default Address";

      combined.push({
        id: "primary",
        label: label,
        text: originalText,
        is_default: false,
      });
    }

    addrs.forEach((a: any) => {
      const addrText = [
        a.flat,
        a.area,
        a.city,
        a.state ? `${a.state} - ${a.pincode}` : a.pincode,
      ].filter(Boolean).join(", ");
      
      combined.push({
        id: a.id,
        label: a.label || "Address",
        text: addrText,
        is_default: a.is_default,
      });
    });

    return combined;
  };

  useEffect(() => {
    const addresses = getDisplayAddresses();
    if (addresses.length > 0) {
      const defaultAddr = addresses.find(a => a.is_default) || addresses[0];
      setSelectedAddressId(defaultAddr.id);
      setPickupAddress(defaultAddr.text);
    } else {
      setSelectedAddressId(null);
      setPickupAddress("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, selectedParty, currentUser]);

  // Filter contacts as user types
  useEffect(() => {
    if (searchValue.trim().length > 0) {
      const filtered = contacts.filter(
        (c) =>
          (c.name || "").toLowerCase().includes(searchValue.toLowerCase()) ||
          c.crego_id.toLowerCase().includes(searchValue.toLowerCase())
      );
      setFilteredContacts(filtered);
      setShowDropdown(true);
    } else {
      setFilteredContacts([]);
      setShowDropdown(false);
    }
  }, [searchValue, contacts]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("cheque:order-placed", () => {
      resetStep3State();
    });
    return () => sub.remove();
  }, []);

  const handleDeleteContact = (id: string, e: any) => {
    e.stopPropagation();
    Alert.alert("Delete Contact", "Are you sure you want to delete this contact?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await axiosClient.delete(`/contacts/${id}`);
            setContacts((prev) => prev.filter((c) => c.id !== id));
          } catch (error: any) {
            Alert.alert("Delete Failed", error.response?.data?.message || "Could not delete this contact.");
          }
        },
      },
    ]);
  };

  const renderThingsToRemember = () => (
    <View style={styles.reminderCard}>
      <TouchableOpacity
        style={styles.reminderHeader}
        onPress={() => setReminderExpanded((prev) => !prev)}
        activeOpacity={0.8}
      >
        <Text style={styles.reminderTitle}>Things to Remember</Text>
        <Text style={styles.reminderChevron}>{reminderExpanded ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {reminderExpanded && (
        <View style={styles.reminderBody}>
          {THINGS_TO_REMEMBER.map((item, index) => (
            <View key={index} style={styles.reminderItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.reminderText}>
                {item.text}
                <Text style={styles.reminderHighlight}>{item.highlight}</Text>
                {item.after ? item.after : ""}
              </Text>
            </View>
          ))}

          {/* How To Book */}
          <View style={styles.howToSection}>
            <Text style={styles.howToTitle}>How to Book a Pickup?</Text>
            <TouchableOpacity
              style={styles.howToVideoBox}
              activeOpacity={0.8}
              onPress={() => {
                // Navigate to tutorial or open youtube link
              }}
            >
              <Text style={styles.howToVideoIcon}>▶</Text>
              <Text style={styles.howToVideoText}>Watch Tutorial Video</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  const handleSelectContact = async (contact: Contact) => {
    setSearchValue(contact.crego_id);
    setShowDropdown(false);
    setStep1Error(null);
    try {
      await axiosClient.post(`/contacts/${contact.id}/use`);
    } catch {
      // Usage tracking is non-blocking.
    }
  };

  const handleStep1Continue = async () => {
    const cleanVal = searchValue.trim().toUpperCase();
    const isValidId = /^[A-Z]{3}\d{4}$/.test(cleanVal);
    const isValidPhone = /^\d{10}$/.test(cleanVal);

    if (!isValidId && !isValidPhone) {
      setStep1Error("Invalid format. Use 10 digits (phone) or 3 letters + 4 digits (Crego ID)");
      return;
    }

    setStep1Error(null);
    setIsSearchingParty(true);
    try {
      const response = await axiosClient.get(`/auth/search?q=${encodeURIComponent(cleanVal)}`);
      const result = response.data;

      if (!result?.success || !result.data) {
        setStep1Error("Mobile number or Crego ID not found.");
        return;
      }

      if (result.data.multiple && Array.isArray(result.data.accounts)) {
        setMultipleAccounts(result.data.accounts);
        setSelectedAccount(null);
        setSelectedParty(null);
      } else {
        setMultipleAccounts([]);
        setSelectedAccount(null);
        setSelectedParty(result.data);
      }

      setStep(2);
    } catch (error: any) {
      setStep1Error(error.response?.data?.message || "Mobile number or Crego ID not found.");
    } finally {
      setIsSearchingParty(false);
    }
  };

  // Adjust cheque data rows based on counter
  const handleChequeCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 10) return;
    setChequeCount(newCount);

    const diff = newCount - chequesData.length;
    if (diff > 0) {
      const newRows = [...chequesData];
      for (let i = 0; i < diff; i++) {
        newRows.push(createEmptyCheque());
      }
      setChequesData(newRows);
    } else if (diff < 0) {
      setChequesData(chequesData.slice(0, newCount));
    }
  };

  const handleChequeDataChange = (index: number, field: string, value: any) => {
    const updated = [...chequesData];
    updated[index] = { ...updated[index], [field]: value };
    setChequesData(updated);
  };

  // ─── Cheque image capture (camera or gallery, with built-in crop) ───
  // Mirrors the web app's CameraCapture + SimpleCropper flow, adapted to
  // native pickers so cropping happens in the OS-provided editor.
  const captureChequeImage = async (index: number, source: "camera" | "library") => {
    try {
      const permission =
        source === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          `Please allow ${source === "camera" ? "camera" : "photo library"} access to attach the cheque image.`
        );
        return;
      }

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              quality: 0.8,
            });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      const uri = result.assets[0].uri;
      const updated = [...chequesData];
      updated[index] = { ...updated[index], imageUri: uri, imageUploaded: true };
      setChequesData(updated);
    } catch (error) {
      Alert.alert("Upload Failed", "Could not attach the cheque image. Please try again.");
    }
  };

  const pickChequeImage = (index: number) => {
    Alert.alert("Cheque Image", "Choose how you'd like to add the cheque photo", [
      { text: "Take Photo", onPress: () => captureChequeImage(index, "camera") },
      { text: "Choose from Gallery", onPress: () => captureChequeImage(index, "library") },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // ─── Date pickers ───
  const getPickupPickerBounds = () => {
    const bounds = getPickupDateBounds();
    return {
      min: toDateOnly(bounds.min) || new Date(),
      max: toDateOnly(bounds.max) || new Date(),
    };
  };

  const getDepositPickerBounds = (index: number) => {
    const bounds = getDepositDateBounds(pickupDate);
    const boundsMin = toDateOnly(bounds.min);
    const boundsMax = toDateOnly(bounds.max);
    const prevDate = index > 0 ? toDateOnly(chequesData[index - 1]?.depositDate || "") : null;
    const min = prevDate && boundsMin && prevDate > boundsMin ? prevDate : boundsMin;
    return { min: min || new Date(), max: boundsMax || new Date() };
  };

  const openPickupDatePicker = () => {
    const bounds = getPickupPickerBounds();
    setTempPickedDate(toDateOnly(pickupDate) || bounds.min);
    setActiveDatePicker({ type: "pickup" });
  };

  const openDepositDatePicker = (index: number) => {
    if (!pickupDate.trim()) {
      Alert.alert("Pickup Date Required", "Please select a pickup date first.");
      return;
    }
    const bounds = getDepositPickerBounds(index);
    setTempPickedDate(toDateOnly(chequesData[index]?.depositDate || "") || bounds.min);
    setActiveDatePicker({ type: "deposit", index });
  };

  const applyPickedDate = (date: Date, picker = activeDatePicker) => {
    if (!picker) return;
    const formatted = formatInputDate(date);

    // Block weekends and national holidays for pickup dates
    if (picker.type === "pickup" && isWeekendOrHoliday(formatted)) {
      Alert.alert(
        "Invalid Date",
        "Pickup cannot be scheduled on Saturdays, Sundays, or national holidays. Please select a working day."
      );
      return;
    }

    if (picker.type === "pickup") {
      setPickupDate(formatted);
      // Clear any deposit dates that fall outside the newly recalculated bounds,
      // same behavior as the web app's handlePickupDateChange.
      const bounds = getDepositDateBounds(formatted);
      setChequesData((prev) =>
        prev.map((row) => {
          if (!row.depositDate) return row;
          if (row.depositDate < bounds.min || row.depositDate > bounds.max) {
            return { ...row, depositDate: "" };
          }
          return row;
        })
      );
    } else {
      handleChequeDataChange(picker.index, "depositDate", formatted);
    }
  };

  const handleDatePickerChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      const picker = activeDatePicker;
      setActiveDatePicker(null);
      if (event.type !== "set" || !selectedDate) return;
      applyPickedDate(selectedDate, picker);
      return;
    }
    // iOS: keep the picker open and just track the in-progress selection
    // until the user taps Done.
    if (selectedDate) setTempPickedDate(selectedDate);
  };

  const confirmIosDatePicker = () => {
    applyPickedDate(tempPickedDate);
    setActiveDatePicker(null);
  };

  // Calculate totals
  const totalChequeAmount = chequesData.reduce((sum, item) => {
    const amt = parseFloat(String(item.amount || "").replace(/,/g, "")) || 0;
    return sum + amt;
  }, 0);

  const handlingFee = Number(fees.base_cheque_fee || 0);
  const additionalCheques = Math.max(0, chequeCount - 1);
  const deliveryFee = additionalCheques * Number(fees.additional_cheque_fee || 0);
  const platformFee = Number(fees.platform_fee || 0);
  const totalPayable = handlingFee + deliveryFee + platformFee;

  const buildOrderPayload = () => {
    const orderData = {
      payment_type: type,
      payee_data: selectedParty,
      bank_account_id: selectedBank,
      pickup_date: pickupDate,
      pickup_address: pickupAddress.trim(),
      is_single_invoice: singleInvoice ? "Yes" : "No",
      num_cheques: chequeCount,
      total_amount: totalChequeAmount,
      total_payable: totalPayable,
      pickup_consent: true,
    };

    const sharedInvoice = singleInvoice ? chequesData[0]?.invoice || "" : "";
    const cheques = chequesData.map((c) => ({
      amount: String(c.amount || "").replace(/,/g, "").trim(),
      date: c.depositDate,
      invoice: singleInvoice ? sharedInvoice : c.invoice || "",
      chequeNumber: c.chequeNo.trim(),
      ifscCode: c.ifscCode.trim().toUpperCase(),
      accountNumber: c.accountNumber.trim(),
    }));

    return { orderData, cheques };
  };

  const resetStep3State = () => {
    setStep(1);
    setSearchValue("");
    setSelectedParty(null);
    setSelectedAccount(null);
    setMultipleAccounts([]);
    setSelectedBank("");
    setPickupDate("");
    setChequeCount(1);
    setSingleInvoice(false);
    setChequesData([createEmptyCheque()]);
    setIsAuthorized(false);
    setShowBankDropdown(false);
    setIsCtmViewed(false);
    setCtmAccessText("");
  };

  const handleViewCtmScore = async () => {
    if (!selectedParty) return;
    setIsCtmLoading(true);
    try {
      const score = Number(selectedParty.ctmScore ?? selectedParty.ctm_score ?? 0);
      const meta = selectedParty.ctmScoreMeta || selectedParty.ctm_score_meta || {};
      const statusRes = await axiosClient.get("/ctm/status");
      const status = statusRes.data || {};

      if (!status.success || !status.allowed) {
        Alert.alert(
          "CTM View Limit Reached",
          status.message || "Your free CTM views are finished for this month. Please use the web app to unlock unlimited CTM views."
        );
        return;
      }

      if (!isCtmViewed && !status.isSubscribed) {
        const recordRes = await axiosClient.post("/ctm/record-view");
        const recordData = recordRes.data || {};
        if (!recordData.success) {
          Alert.alert("CTM Score", recordData.message || "Could not record this CTM view.");
          return;
        }
        setCtmAccessText(
          typeof recordData.remainingFree === "number"
            ? `${recordData.remainingFree} free CTM views left this month`
            : ""
        );
      } else if (status.isSubscribed) {
        setCtmAccessText("Unlimited CTM views active");
      } else if (typeof status.remainingFree === "number") {
        setCtmAccessText(`${status.remainingFree} free CTM views left this month`);
      }

      setIsCtmViewed(true);
      Alert.alert("CTM Score Details", `Score: ${score}/100\nRating: ${getCtmStatusText(score, meta)}`);
    } catch (error: any) {
      Alert.alert("CTM Score", getApiErrorMessage(error, "Unable to load CTM score right now."));
    } finally {
      setIsCtmLoading(false);
    }
  };

  // Validates Step 3, then hands off to the PaymentMethod screen (mirrors the
  // web app's separate Step4Payment step) instead of completing the order here.
  const handleContinueToPayment = () => {
    if (!selectedParty) {
      Alert.alert("Party Required", "Please verify the party details before continuing.");
      setStep(1);
      return;
    }

    const validationMessage = validateStep3Fields({
      type,
      selectedBank,
      pickupDate,
      pickupAddress,
      isAuthorized,
      chequesData,
    });
    if (validationMessage) {
      Alert.alert("Check Details", validationMessage);
      return;
    }

    const { orderData, cheques } = buildOrderPayload();
    const chequeImages =
      type === "give" ? chequesData.map((row) => ({ uri: row.imageUri || null })) : [];

    navigation.navigate("PaymentMethod", {
      totalAmount: totalPayable,
      orderData,
      cheques,
      chequeImages,
      numCheques: chequeCount,
      handlingFee,
      deliveryFee,
      platformFee,
      additionalCheques,
      perChequeRate: Number(fees.additional_cheque_fee || 0),
      pickupDate,
    });
  };

  // Render Functions for Steps
  const renderStep1 = () => {
    const noteText =
      type === "collect"
        ? "Collect Cheque from Party option – Used when you want to receive payment through cheque."
        : "Give Cheque to Party option – Used when you want to make payment through cheque.";

    return (
      <View>
        {/* Toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, type === "collect" && styles.toggleBtnActive]}
            onPress={() => {
              setType("collect");
              setStep1Error(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.toggleIcon}>📥</Text>
            <Text style={[styles.toggleLabel, type === "collect" && styles.toggleLabelActive]}>
              Collect cheque{"\n"}from party
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, type === "give" && styles.toggleBtnActive]}
            onPress={() => {
              setType("give");
              setStep1Error(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.toggleIcon}>📤</Text>
            <Text style={[styles.toggleLabel, type === "give" && styles.toggleLabelActive]}>
              Give cheque{"\n"}to party
            </Text>
          </TouchableOpacity>
        </View>

        {/* Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Phone number or Crego ID</Text>
          {step1Error ? <Text style={styles.errorText}>{step1Error}</Text> : null}
          <TextInput
            style={[styles.input, step1Error ? styles.inputError : null]}
            placeholder="Eg: 8639XXXXXX or CAA0001 or IAA0001"
            placeholderTextColor="#9CA3AF"
            value={searchValue}
            onChangeText={(v) => {
              setSearchValue(v);
              setStep1Error(null);
            }}
            autoCapitalize="characters"
          />

          {/* Saved Contacts Dropdown */}
          {showDropdown && filteredContacts.length > 0 && (
            <View style={styles.dropdownCard}>
              {filteredContacts.map((contact) => (
                <TouchableOpacity
                  key={contact.id}
                  style={styles.dropdownItem}
                  onPress={() => handleSelectContact(contact)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dropdownName}>{contact.name}</Text>
                    <Text style={styles.dropdownSub}>
                      {contact.crego_id || contact.cregoId} • Used {contact.usage_count ?? contact.usedCount ?? 0}x
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={(e) => handleDeleteContact(contact.id, e)}
                  >
                    <Text style={styles.deleteBtnText}>🗑️</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[styles.continueBtn, !searchValue.trim() && styles.continueBtnDisabled]}
          onPress={handleStep1Continue}
          disabled={!searchValue.trim()}
          activeOpacity={0.8}
        >
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>

        {/* Note info */}
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>
            <Text style={styles.noteBold}>Note: </Text>
            {noteText}
          </Text>
        </View>

        {/* Things to Remember Card */}
        {renderThingsToRemember()}
      </View>
    );
  };

  const renderStep2 = () => {
    const accounts = multipleAccounts.length > 0 ? multipleAccounts : selectedParty ? [selectedParty] : [];
    const activeParty = multipleAccounts.length > 0 ? selectedAccount : selectedParty;
    const canContinue = Boolean(activeParty && !activeParty.isOwnAccount);

    return (
      <>
        {/* Heading */}
        <View style={styles.verifyContainer}>
          <Text style={styles.verificationTitle}>Verify Party Details</Text>

          {/* Party Card */}
          {accounts.map((account, idx) => {
            const isSelected = activeParty?.cregoId === account.cregoId;

            return (
              <TouchableOpacity
                key={account.cregoId || idx}
                activeOpacity={0.85}
                style={[
                  styles.partyCard,
                  isSelected && styles.partyCardSelected,
                  account.isOwnAccount && styles.partyCardDisabled,
                ]}
                onPress={() => {
                  if (multipleAccounts.length > 0) {
                    setSelectedAccount(account);
                  }
                }}
              >
                {account.type === "business" ? (
                  <>
                    {(account.legalName || account.businessName) && (
                      <View style={styles.verifiedRow}>
                        <Text style={styles.verifiedLabel}>Legal Name :</Text>
                        <Text style={styles.verifiedValue}>{account.legalName || account.businessName}</Text>
                      </View>
                    )}

                    {(account.tradeName || account.businessName) && (
                      <View style={styles.verifiedRow}>
                        <Text style={styles.verifiedLabel}>Trade Name :</Text>
                        <Text style={styles.verifiedValue}>{account.tradeName || account.businessName}</Text>
                      </View>
                    )}

                    {account.ownerName &&
                      String(account.ownerName).trim().toLowerCase() !==
                        String(account.legalName || account.businessName || "").trim().toLowerCase() && (
                        <View style={styles.verifiedRow}>
                          <Text style={styles.verifiedLabel}>Owner Name :</Text>
                          <Text style={styles.verifiedValue}>{account.ownerName}</Text>
                        </View>
                      )}

                    {account.gstin && (
                      <View style={styles.verifiedRow}>
                        <Text style={styles.verifiedLabel}>GSTIN Number :</Text>
                        <Text style={styles.verifiedValue}>{account.gstin}</Text>
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    {account.contactName && (
                      <View style={styles.verifiedRow}>
                        <Text style={styles.verifiedLabel}>Name :</Text>
                        <Text style={styles.verifiedValue}>{account.contactName}</Text>
                      </View>
                    )}

                    {account.aadhaar && (
                      <View style={styles.verifiedRow}>
                        <Text style={styles.verifiedLabel}>Aadhaar Number :</Text>
                        <Text style={styles.verifiedValue}>{maskAadhaar(account.aadhaar)}</Text>
                      </View>
                    )}
                  </>
                )}

                <View style={styles.verifiedRow}>
                  <Text style={styles.verifiedLabel}>Crego ID :</Text>
                  <Text style={styles.verifiedValue}>{account.cregoId}</Text>
                </View>

                <View style={styles.verifiedRow}>
                  <Text style={styles.verifiedLabel}>Address :</Text>
                  <Text style={styles.verifiedValue}>{formatAddress(account)}</Text>
                </View>

                {account.isOwnAccount && (
                  <Text style={styles.errorText}>This is your own account. You cannot use it for this transaction.</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Continue */}
        <TouchableOpacity
          style={[styles.continueBtn, !canContinue && styles.continueBtnDisabled]}
          disabled={!canContinue}
          onPress={() => {
            if (activeParty) {
              setSelectedParty(activeParty);
              setIsCtmViewed(false);
              setCtmAccessText("");
              setStep(3);
            }
          }}
        >
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>

        {/* Go Back */}
        <TouchableOpacity style={styles.backBtnWhite} onPress={() => setStep(1)}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>

        {/* Reminder */}
        {renderThingsToRemember()}
      </>
    );
  };

  const renderStep3 = () => {
    const selectedBankObj = bankAccounts.find((bank) => getBankId(bank) === selectedBank);
    const selectedBankLabel = selectedBankObj ? formatBankLabel(selectedBankObj) : "Select bank account";

    return (
      <View>
        {/* Receiver Info */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>{type === "collect" ? "Payer Information" : "Receiver Information"}</Text>

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>{selectedParty?.type === "business" ? "Legal Name :" : "Name :"}</Text>
            <Text style={styles.verifiedValue}>{getPartyDisplayName(selectedParty)}</Text>
          </View>

          {selectedParty?.tradeName || selectedParty?.businessName ? (
            <View style={styles.verifiedRow}>
              <Text style={styles.verifiedLabel}>Trade Name :</Text>
              <Text style={styles.verifiedValue}>{selectedParty.tradeName || selectedParty.businessName}</Text>
            </View>
          ) : null}

          {selectedParty?.gstin ? (
            <View style={styles.verifiedRow}>
              <Text style={styles.verifiedLabel}>GSTIN Number :</Text>
              <Text style={styles.verifiedValue}>{selectedParty.gstin}</Text>
            </View>
          ) : null}

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>Address :</Text>
            <Text style={styles.verifiedValue}>{formatAddress(selectedParty) || "Address not available"}</Text>
          </View>

          <TouchableOpacity
            style={[styles.ctmScoreBtn, isCtmLoading && styles.ctmScoreBtnDisabled]}
            onPress={handleViewCtmScore}
            disabled={isCtmLoading}
          >
            {isCtmLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.ctmScoreBtnText}>{isCtmViewed ? "View CTM Score Again" : "View CTM Score"}</Text>
            )}
          </TouchableOpacity>
          {isCtmViewed ? (
            <View style={styles.ctmScoreDetails}>
              <Text style={styles.ctmScoreValue}>
                {Number(selectedParty?.ctmScore ?? selectedParty?.ctm_score ?? 0)}/100
              </Text>
              <Text style={styles.ctmScoreStatus}>
                {getCtmStatusText(
                  Number(selectedParty?.ctmScore ?? selectedParty?.ctm_score ?? 0),
                  selectedParty?.ctmScoreMeta || selectedParty?.ctm_score_meta || {}
                )}
              </Text>
              {ctmAccessText ? <Text style={styles.ctmAccessText}>{ctmAccessText}</Text> : null}
            </View>
          ) : null}
        </View>

        {/* Cheque Payment Details Form */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Cheque Payment Details</Text>

          {/* Select Bank A/C */}
          <Text style={styles.fieldLabel}>{type === "collect" ? "Select Deposit Bank A/C" : "Select Payee Bank A/C"}</Text>
          <TouchableOpacity
            style={styles.dropdownSelector}
            onPress={() => setShowBankDropdown(!showBankDropdown)}
          >
            <Text style={styles.dropdownSelectorText}>{selectedBankLabel}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>

          {showBankDropdown && (
            <View style={styles.bankDropdownWrap}>
              {bankAccounts.length > 0 ? bankAccounts.map((b) => (
                <TouchableOpacity
                  key={getBankId(b)}
                  style={styles.bankDropdownItem}
                  onPress={() => {
                    setSelectedBank(getBankId(b));
                    setShowBankDropdown(false);
                  }}
                >
                  <Text style={styles.bankDropdownText}>{formatBankLabel(b)}</Text>
                </TouchableOpacity>
              )) : (
                <Text style={styles.bankDropdownText}>No bank accounts available</Text>
              )}
            </View>
          )}

          {/* Select Pickup Date */}
          <Text style={styles.fieldLabel}>Select Pickup Date</Text>
          <TouchableOpacity style={styles.dateInputBtn} onPress={openPickupDatePicker} activeOpacity={0.7}>
            <Text style={pickupDate ? styles.dateInputText : styles.dateInputPlaceholder}>
              {pickupDate ? formatDateForDisplay(pickupDate) : "Select pickup date"}
            </Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>

          {/* Number of Cheques to be Collected counter */}
          <View style={styles.counterRow}>
            <Text style={styles.counterLabel}>Enter Number of Cheques to be Collected :</Text>
            <View style={styles.counterControls}>
              <TouchableOpacity
                style={styles.counterBtn}
                onPress={() => handleChequeCountChange(chequeCount - 1)}
              >
                <Text style={styles.counterBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.counterVal}>{String(chequeCount).padStart(2, "0")}</Text>
              <TouchableOpacity
                style={styles.counterBtn}
                onPress={() => handleChequeCountChange(chequeCount + 1)}
              >
                <Text style={styles.counterBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Single Invoice Toggle */}
          <View style={styles.invoiceToggleRow}>
            <Text style={styles.invoiceToggleLabel}>Is the Cheque Payment for a single invoice :</Text>
            <View style={styles.invoiceToggleBtns}>
              <TouchableOpacity
                style={[styles.invoiceBtn, singleInvoice && styles.invoiceBtnActive]}
                onPress={() => setSingleInvoice(true)}
              >
                <Text style={[styles.invoiceBtnText, singleInvoice && styles.invoiceBtnTextActive]}>
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.invoiceBtn, !singleInvoice && styles.invoiceBtnActive]}
                onPress={() => setSingleInvoice(false)}
              >
                <Text style={[styles.invoiceBtnText, !singleInvoice && styles.invoiceBtnTextActive]}>
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Cheque Rows Form */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableCol, { flex: 1 }]}>Sl.No</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque Amt. (₹)</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Deposit Date</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Invoice</Text>
            {type === "give" ? <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque Image</Text> : null}
            {type === "give" ? <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque No.</Text> : null}
          </View>

          {chequesData.map((row, idx) => {
            const unlocked = isChequeRowUnlocked(idx, pickupDate, chequesData, type);
            return (
              <React.Fragment key={idx}>
                <View style={[styles.tableDataRow, !unlocked && styles.rowLocked]}>
                  <Text style={[styles.tableColVal, { flex: 1, textAlign: "center" }]}>{idx + 1}</Text>
                  <TextInput
                    style={[styles.tableInput, { flex: 2.5 }]}
                    placeholder="eg: 5,000"
                    keyboardType="numeric"
                    editable={unlocked}
                    value={row.amount ? formatIndianNumber(row.amount.replace(/,/g, "")) : ""}
                    onChangeText={(v) => handleChequeDataChange(idx, "amount", v.replace(/,/g, ""))}
                  />
                  <TouchableOpacity
                    style={[styles.tableInput, { flex: 2.5 }, !unlocked && styles.cellDisabled]}
                    disabled={!unlocked}
                    onPress={() => openDepositDatePicker(idx)}
                  >
                    <Text style={row.depositDate ? styles.tableDateText : styles.tableDatePlaceholder}>
                      {row.depositDate ? formatDateForDisplay(row.depositDate) : "Select date"}
                    </Text>
                  </TouchableOpacity>
                  {type === "give" ? (
                    <TouchableOpacity
                      style={[styles.imageUploadCell, { flex: 2.5 }, !unlocked && styles.cellDisabled]}
                      disabled={!unlocked}
                      onPress={() => {
                        if (row.imageUri) {
                          setPreviewIndex(idx);
                          setPreviewImageUri(row.imageUri);
                        } else {
                          pickChequeImage(idx);
                        }
                      }}
                    >
                      {row.imageUri ? (
                        <Image source={{ uri: row.imageUri }} style={styles.chequeThumbnail} />
                      ) : (
                        <Text style={styles.uploadCellText}>📎 Upload</Text>
                      )}
                    </TouchableOpacity>
                  ) : null}
                  <TextInput
                    style={[styles.tableInput, { flex: 2.5 }]}
                    placeholder={type === "give" ? "Cheque No." : "Invoice No."}
                    editable={unlocked}
                    value={type === "give" ? row.chequeNo : row.invoice}
                    onChangeText={(v) => handleChequeDataChange(idx, type === "give" ? "chequeNo" : "invoice", v)}
                  />
                </View>
                {unlocked && parseAmountValue(row.amount) > 0 ? (
                  <Text style={styles.amountWordsText}>
                    ₹ {formatIndianNumber(String(parseAmountValue(row.amount)))} — {numberToWords(parseAmountValue(row.amount))}
                  </Text>
                ) : null}
                {!unlocked && idx > 0 ? (
                  <Text style={styles.lockedHint}>Complete Cheque #{idx} to unlock Cheque #{idx + 1}</Text>
                ) : null}
              </React.Fragment>
            );
          })}

          {type === "give"
            ? chequesData.map((row, idx) => {
                const unlocked = isChequeRowUnlocked(idx, pickupDate, chequesData, type);
                return (
                  <View key={`give-details-${idx}`} style={[styles.giveDetailsBlock, !unlocked && styles.rowLocked]}>
                    <Text style={styles.giveDetailsTitle}>Cheque #{idx + 1} bank details</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="IFSC Code"
                      editable={unlocked}
                      value={row.ifscCode}
                      autoCapitalize="characters"
                      onChangeText={(v) => handleChequeDataChange(idx, "ifscCode", v.toUpperCase())}
                    />
                    <TouchableOpacity
                      style={[styles.input, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}
                      onPress={() => {
                        if (unlocked) {
                          setOpenRowBankDropdown(openRowBankDropdown === idx ? null : idx);
                        }
                      }}
                      activeOpacity={unlocked ? 0.7 : 1}
                    >
                      <Text style={{ color: row.accountNumber ? "#1F2937" : "#9CA3AF", fontSize: 14 }}>
                        {row.accountNumber || "Account Number"}
                      </Text>
                      <Text style={{ color: "#64748B", transform: [{ rotate: openRowBankDropdown === idx ? "180deg" : "0deg" }] }}>▼</Text>
                    </TouchableOpacity>
                    {openRowBankDropdown === idx && (
                      <View style={[styles.dropdownList, { marginTop: 4, marginBottom: 10, borderWidth: 1, borderColor: "#E5E7EB" }]}>
                        {bankAccounts.length === 0 ? (
                          <Text style={{ padding: 12, color: "#9CA3AF" }}>No bank accounts found</Text>
                        ) : (
                          bankAccounts.map((bank) => {
                            const bankId = getBankId(bank);
                            const accNo = String(bank?.account_no || bank?.accountNo || bank?.account_number || "");
                            const bankName = bank?.bank_name || bank?.bankName || "";
                            const ifsc = String(bank?.ifsc_code || bank?.ifscCode || "");
                            return (
                              <TouchableOpacity
                                key={bankId}
                                style={styles.dropdownItem}
                                onPress={() => {
                                  handleChequeDataChange(idx, "accountNumber", accNo);
                                  if (ifsc) {
                                    handleChequeDataChange(idx, "ifscCode", ifsc.toUpperCase());
                                  }
                                  setOpenRowBankDropdown(null);
                                }}
                              >
                                <Text style={styles.dropdownItemText}>{`${bankName} • ${accNo}`}</Text>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    )}
                  </View>
                );
              })
            : null}
        </View>

        {/* Pickup Address Card */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Pickup Address</Text>
          <Text style={styles.subtext}>Agent will pick up from this address</Text>

          {(() => {
            const displayAddresses = getDisplayAddresses();
            if (displayAddresses.length > 0) {
              return displayAddresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <TouchableOpacity
                    key={addr.id}
                    style={[
                      styles.addressCard,
                      isSelected && styles.addressCardSelected,
                    ]}
                    onPress={() => {
                      setSelectedAddressId(addr.id);
                      setPickupAddress(addr.text);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <Text style={[styles.addressHeaderLabel, isSelected && { color: "#6D28D9" }]}>
                          {addr.label}
                        </Text>
                        {addr.is_default && (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultBadgeText}>✓ Default</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.addressText}>{addr.text}</Text>
                    </View>
                  </TouchableOpacity>
                );
              });
            }

            // Fallback if no addresses exist
            return (
              <View style={[styles.addressCard, styles.addressCardSelected]}>
                <View style={[styles.radioOuter, styles.radioOuterActive]}>
                  <View style={styles.radioInner} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressHeaderLabel}>Pickup Address</Text>
                  <TextInput
                    style={[styles.input, styles.addressInput]}
                    multiline
                    value={pickupAddress}
                    onChangeText={setPickupAddress}
                    placeholder="Enter pickup address"
                    editable={type === "give"}
                  />
                </View>
              </View>
            );
          })()}

          {/* Add New Address — only for "give" type */}
          {type === "give" && (
            <TouchableOpacity
              style={styles.addAddressBtn}
              onPress={() => setShowAddressModal(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.addAddressBtnText}>＋  Add New Address</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Address Form Modal — only rendered for "give" type */}
        {type === "give" && (
          <AddressFormModal
            visible={showAddressModal}
            onClose={() => setShowAddressModal(false)}
            onSaved={async () => {
              try {
                const res = await axiosClient.get("/auth/profile");
                const account = res.data?.accounts?.[0] || {};
                const addresses: AddressRecord[] = account.addresses || [];
                setSavedAddresses(addresses);
                const newDefault = addresses.find((a) => a.is_default) || addresses[addresses.length - 1];
                if (newDefault) {
                  setSelectedAddressId(newDefault.id);
                  const addrText = [
                    newDefault.flat,
                    newDefault.area,
                    newDefault.city,
                    newDefault.state ? `${newDefault.state} - ${newDefault.pincode}` : newDefault.pincode,
                  ].filter(Boolean).join(", ");
                  setPickupAddress(addrText);
                }
              } catch {
                // silently ignore
              }
              setShowAddressModal(false);
            }}
            existingAddresses={savedAddresses}
            editingAddress={null}
            accountId={accountId}
          />
        )}

        {/* Floating / Bottom Summary Panel */}
        <View style={styles.summaryPanel}>
          <View style={styles.summaryRowItem}>
            <Text style={styles.summaryLabelText}>No of Cheques</Text>
            <Text style={styles.summaryValueText}>{String(chequeCount).padStart(2, "0")}</Text>
          </View>

          <View style={styles.summaryRowItem}>
            <Text style={styles.summaryLabelText}>Total {type === "collect" ? "Receivable" : "Payable"} Amt.</Text>
            <Text style={styles.summaryValueText}>₹{formatIndianNumber(totalChequeAmount.toFixed(2))}</Text>
          </View>
          {totalChequeAmount > 0 ? (
            <Text style={styles.amountWordsSmall}>{numberToWords(totalChequeAmount)}</Text>
          ) : null}

          <View style={styles.divider} />

          <Text style={styles.feeHeader}>Payment Information ⓘ</Text>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Cheque Handling Fee</Text>
            <Text style={styles.feeVal}>₹{formatIndianNumber(handlingFee.toFixed(2))}</Text>
          </View>

          {additionalCheques > 0 ? (
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Additional Cheques ({additionalCheques} x ₹{Number(fees.additional_cheque_fee || 0).toFixed(2)})</Text>
              <Text style={styles.feeVal}>₹{formatIndianNumber(deliveryFee.toFixed(2))}</Text>
            </View>
          ) : null}

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Platform Fee</Text>
            <Text style={styles.feeVal}>₹{formatIndianNumber(platformFee.toFixed(2))}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalVal}>₹{formatIndianNumber(totalPayable.toFixed(2))}</Text>
          </View>

          {/* Authorize Checkbox */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setIsAuthorized(!isAuthorized)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, isAuthorized && styles.checkboxChecked]}>
              {isAuthorized && <Text style={styles.checkboxTick}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>
              Please confirm that you authorize this cheque for pickup and delivery through our third-party
              delivery partner.
            </Text>
          </TouchableOpacity>

          {/* Action Buttons */}
          <TouchableOpacity
            style={[styles.continueBtn, !isAuthorized && styles.continueBtnDisabled]}
            onPress={handleContinueToPayment}
            disabled={!isAuthorized}
            activeOpacity={0.8}
          >
            <Text style={styles.continueBtnText}>Continue to Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backBtnWhite}
            onPress={() => setStep(2)}
            activeOpacity={0.8}
          >
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Cheque image preview modal — mirrors the web app's preview + retake dialog */}
      <Modal
        visible={!!previewImageUri}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setPreviewImageUri(null);
          setPreviewIndex(null);
        }}
      >
        <View style={styles.previewBackdrop}>
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>Cheque Preview</Text>
            {previewImageUri ? (
              <Image source={{ uri: previewImageUri }} style={styles.previewImage} resizeMode="contain" />
            ) : null}
            <View style={styles.previewActions}>
              <TouchableOpacity
                style={styles.previewCloseBtn}
                onPress={() => {
                  setPreviewImageUri(null);
                  setPreviewIndex(null);
                }}
              >
                <Text style={styles.previewCloseText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.previewRetakeBtn}
                onPress={() => {
                  const idx = previewIndex;
                  setPreviewImageUri(null);
                  setPreviewIndex(null);
                  if (idx !== null) pickChequeImage(idx);
                }}
              >
                <Text style={styles.previewRetakeText}>Retake</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Date picker */}
      {activeDatePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={tempPickedDate}
          mode="date"
          display="default"
          minimumDate={
            activeDatePicker.type === "pickup"
              ? getPickupPickerBounds().min
              : getDepositPickerBounds(activeDatePicker.index).min
          }
          maximumDate={
            activeDatePicker.type === "pickup"
              ? getPickupPickerBounds().max
              : getDepositPickerBounds(activeDatePicker.index).max
          }
          onChange={handleDatePickerChange}
        />
      )}

      {activeDatePicker && Platform.OS === "ios" && (
        <Modal transparent animationType="slide" onRequestClose={() => setActiveDatePicker(null)}>
          <View style={styles.datePickerBackdrop}>
            <View style={styles.datePickerCard}>
              <DateTimePicker
                value={tempPickedDate}
                mode="date"
                display="spinner"
                themeVariant="light"
                style={styles.iosDatePicker}
                minimumDate={
                  activeDatePicker.type === "pickup"
                    ? getPickupPickerBounds().min
                    : getDepositPickerBounds(activeDatePicker.index).min
                }
                maximumDate={
                  activeDatePicker.type === "pickup"
                    ? getPickupPickerBounds().max
                    : getDepositPickerBounds(activeDatePicker.index).max
                }
                onChange={handleDatePickerChange}
              />
              <View style={styles.datePickerActions}>
                <TouchableOpacity style={styles.datePickerCancelBtn} onPress={() => setActiveDatePicker(null)}>
                  <Text style={styles.datePickerCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.datePickerDoneBtn} onPress={confirmIosDatePicker}>
                  <Text style={styles.datePickerDoneText}>Done</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },

  /* Step 1 Styles */
  toggleRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 14,
    marginTop: 14,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  toggleBtnActive: {
    borderColor: "#4ADE80",
    backgroundColor: "#F0FDF4",
  },
  toggleIcon: { fontSize: 20 },
  toggleLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    lineHeight: 17,
  },
  toggleLabelActive: {
    color: "#166534",
    fontWeight: "700",
  },
  inputSection: {
    marginHorizontal: 14,
    marginBottom: 14,
    position: "relative",
    zIndex: 100,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  inputError: {
    borderColor: "#EF4444",
  },
  errorText: {
    fontSize: 11,
    color: "#EF4444",
    marginBottom: 6,
    fontWeight: "500",
  },
  continueBtn: {
    backgroundColor: COLORS.green,
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 14,
    marginTop: 20,
    marginBottom: 14,
  },
  continueBtnDisabled: {
    backgroundColor: COLORS.slate300,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#166534",
  },
  backBtnWhite: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    marginHorizontal: 14,
    marginBottom: 14,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4B5563",
  },
  noteBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#6D28D9",
    marginHorizontal: 14,
    marginBottom: 14,
  },
  noteText: {
    fontSize: 11,
    color: "#4B5563",
    lineHeight: 16,
  },
  noteBold: {
    fontWeight: "800",
    color: "#1F2937",
  },

  /* Dropdown Card */
  dropdownCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 6,
    position: "absolute",
    top: 70,
    left: 0,
    right: 0,
    zIndex: 999,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 5,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
  },
  dropdownSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  deleteBtn: {
    padding: 8,
  },
  deleteBtnText: {
    fontSize: 16,
  },

  /* Things to Remember Card */
  reminderCard: {
    marginHorizontal: 14,
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  reminderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
  },
  reminderChevron: {
    fontSize: 12,
    color: "#6B7280",
  },
  reminderBody: {
    padding: 14,
  },
  reminderItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#6D28D9",
    marginTop: 6,
    flexShrink: 0,
  },
  reminderText: {
    fontSize: 12,
    color: "#374151",
    lineHeight: 18,
    flex: 1,
  },
  reminderHighlight: {
    color: "#2563EB",
    fontWeight: "600",
  },
  howToSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  howToTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 10,
  },
  howToVideoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  howToVideoIcon: { fontSize: 24, color: "#6D28D9" },
  howToVideoText: { fontSize: 13, fontWeight: "600", color: "#4B5563" },

  /* Step 2 & 3 Verification Details */
  verifyContainer: {
    marginHorizontal: 14,
    marginTop: 14,
  },
  verificationTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 16,
  },
  verifiedRow: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-start",
  },
  verifiedLabel: {
    width: 110,
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
  },
  verifiedValue: {
    flex: 1,
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "600",
    lineHeight: 18,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    paddingBottom: 6,
  },
  ctmScoreBtn: {
    backgroundColor: "#2563EB",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
    marginTop: 6,
  },
  ctmScoreBtnDisabled: {
    opacity: 0.7,
  },
  ctmScoreBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  ctmScoreDetails: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  ctmScoreValue: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1D4ED8",
  },
  ctmScoreStatus: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
  },
  ctmAccessText: {
    marginTop: 4,
    fontSize: 11,
    color: "#4B5563",
  },

  /* Dropdown Selector */
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginTop: 10,
  },
  dropdownSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  dropdownSelectorText: {
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "600",
  },
  dropdownArrow: {
    fontSize: 11,
    color: "#6B7280",
  },
  bankDropdownWrap: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 4,
    overflow: "hidden",
  },
  bankDropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  bankDropdownText: {
    fontSize: 13,
    color: "#374151",
  },

  /* Counter styling */
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  counterLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  counterControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  counterBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4B5563",
  },
  counterVal: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
  },

  /* Single Invoice toggles */
  invoiceToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  invoiceToggleLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  invoiceToggleBtns: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
  },
  invoiceBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F9FAFB",
  },
  invoiceBtnActive: {
    backgroundColor: "#2563EB",
  },
  invoiceBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B5563",
  },
  invoiceBtnTextActive: {
    color: "#FFFFFF",
  },

  /* Cheque rows grid/table layout */
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#F9FAFB",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  tableCol: {
    fontSize: 10,
    fontWeight: "800",
    color: "#6B7280",
    textAlign: "center",
  },
  tableDataRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 4,
  },
  rowLocked: {
    opacity: 0.45,
  },
  cellDisabled: {
    opacity: 0.6,
  },
  lockedHint: {
    fontSize: 10,
    color: "#9CA3AF",
    fontStyle: "italic",
    marginTop: -4,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  amountWordsText: {
    fontSize: 10,
    color: "#6B7280",
    fontStyle: "italic",
    marginTop: -2,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  amountWordsSmall: {
    fontSize: 10,
    color: "#6B7280",
    fontStyle: "italic",
    marginTop: -4,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  tableColVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B5563",
  },
  tableInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 6,
    fontSize: 11,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
    textAlign: "center",
  },
  imageUploadCell: {
    backgroundColor: "#EDE9FE",
    borderWidth: 1,
    borderColor: "#C4B5FD",
    borderRadius: 6,
    paddingVertical: 6,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  chequeThumbnail: {
    width: "100%",
    height: 36,
    borderRadius: 4,
  },
  uploadCellText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#6D28D9",
  },
  giveDetailsBlock: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 8,
  },
  giveDetailsTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#374151",
  },

  /* Pickup Address Section */
  subtext: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: -8,
    marginBottom: 12,
  },
  addressCard: {
    flexDirection: "row",
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    gap: 10,
    alignItems: "flex-start",
    marginBottom: 8,
  },
  addressCardSelected: {
    backgroundColor: "#F0FDF4",
    borderColor: "#4ADE80",
  },
  radioOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#9CA3AF",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  radioOuterActive: {
    borderColor: "#16A34A",
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
  },
  addressHeaderLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 2,
  },
  addressText: {
    fontSize: 12,
    color: "#4B5563",
    lineHeight: 18,
  },
  defaultBadge: {
    backgroundColor: "#DCFCE7",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#15803D",
  },
  addAddressBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#6D28D9",
    borderStyle: "dashed",
    backgroundColor: "#F5F3FF",
  },
  addAddressBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6D28D9",
  },
  addressBody: {
    fontSize: 11,
    color: "#374151",
    lineHeight: 16,
  },
  addressInput: {
    minHeight: 80,
    textAlignVertical: "top",
  },

  /* Summary Panel at Bottom of Step 3 */
  summaryPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  summaryRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  summaryLabelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
  },
  summaryValueText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F2937",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 10,
  },
  feeHeader: {
    fontSize: 12,
    fontWeight: "800",
    color: "#374151",
    marginBottom: 8,
  },
  feeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 3,
  },
  feeLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
  },
  feeVal: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "700",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2937",
  },
  totalVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#2563EB",
  },
  checkboxRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 14,
    alignItems: "flex-start",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: "#9CA3AF",
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  checkboxTick: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 11,
    color: "#4B5563",
    lineHeight: 16,
  },

  partyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  partyCardSelected: {
    borderColor: "#4ADE80",
  },
  partyCardDisabled: {
    opacity: 0.7,
  },

  /* Cheque image preview modal */
  previewBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  previewCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  previewImage: {
    width: "100%",
    height: 260,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  previewActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 16,
  },
  previewCloseBtn: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  previewCloseText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  previewRetakeBtn: {
    backgroundColor: "#3B82F6",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  previewRetakeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  /* Date picker fields */
  dateInputBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  dateInputText: {
    fontSize: 14,
    color: "#1F2937",
    fontWeight: "600",
  },
  dateInputPlaceholder: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  calendarIcon: {
    fontSize: 16,
  },
  tableDateText: {
    fontSize: 11,
    color: "#1F2937",
    fontWeight: "600",
    textAlign: "center",
  },
  tableDatePlaceholder: {
    fontSize: 10,
    color: "#9CA3AF",
    textAlign: "center",
  },
  datePickerBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15,23,42,0.4)",
  },
  datePickerCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 20,
  },
  iosDatePicker: {
    width: "100%",
    height: 216,
  },
  datePickerActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  datePickerCancelBtn: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  datePickerCancelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  datePickerDoneBtn: {
    backgroundColor: "#3B82F6",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  datePickerDoneText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});