import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { DashboardOrder } from "../dashboard-types";
import { DashboardRowActionState } from "../dashboard-utils";

interface OrderActionButtonsProps {
  order: DashboardOrder;
  actionState: DashboardRowActionState;
  onAction: (order: DashboardOrder, action: string, mode: any) => void;
}

export default function OrderActionButtons({ order, actionState, onAction }: OrderActionButtonsProps) {
  const { actions } = actionState;

  if (!actions || actions.length === 0) return null;

  const renderButton = (action: string) => {
    let label = "";
    let btnStyle: any = styles.btnSecondary;
    let textStyle: any = styles.textSecondary;

    switch (action) {
      case "accept":
        label = "Accept";
        btnStyle = styles.btnPrimary;
        textStyle = styles.textPrimary;
        break;
      case "reject":
        label = "Reject";
        btnStyle = styles.btnDanger;
        textStyle = styles.textDanger;
        break;
      case "pay":
        label = "Pay Now";
        btnStyle = styles.btnSuccess;
        textStyle = styles.textSuccess;
        break;
      case "upload":
        label = "Upload Cheque";
        btnStyle = styles.btnPrimary;
        textStyle = styles.textPrimary;
        break;
      case "cancel":
        label = "Cancel Request";
        btnStyle = styles.btnOutlineDanger;
        textStyle = styles.textOutlineDanger;
        break;
      case "edit":
        label = "Edit";
        btnStyle = styles.btnSecondary;
        textStyle = styles.textSecondary;
        break;
      case "download_label":
        label = "Shipping Label";
        btnStyle = styles.btnSecondary;
        textStyle = styles.textSecondary;
        break;
      case "preview":
        label = "Preview Cheque";
        btnStyle = styles.btnSecondary;
        textStyle = styles.textSecondary;
        break;
      case "details":
        label = "View Details";
        btnStyle = styles.btnSecondary;
        textStyle = styles.textSecondary;
        break;
      default:
        return null;
    }

    return (
      <TouchableOpacity
        key={action}
        style={[styles.btn, btnStyle]}
        onPress={() => onAction(order, action, action === "accept" ? "accept" : "edit")}
        activeOpacity={0.7}
      >
        <Text style={[styles.btnText, textStyle]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {actions.map((act) => renderButton(act))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 80,
  },
  btnText: {
    fontSize: 11,
    fontWeight: "700",
  },
  btnPrimary: {
    backgroundColor: "#6D28D9",
  },
  textPrimary: {
    color: "#FFFFFF",
  },
  btnSecondary: {
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  textSecondary: {
    color: "#374151",
  },
  btnSuccess: {
    backgroundColor: "#10B981",
  },
  textSuccess: {
    color: "#FFFFFF",
  },
  btnDanger: {
    backgroundColor: "#EF4444",
  },
  textDanger: {
    color: "#FFFFFF",
  },
  btnOutlineDanger: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  textOutlineDanger: {
    color: "#EF4444",
  },
});
