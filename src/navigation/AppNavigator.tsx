import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LandingScreen from "../screens/Auth/LandingScreen";
import LoginScreen from "../screens/Auth/LoginScreen";
import SignupScreen from "../screens/Auth/SignupScreen";
import SignupOtpScreen from "../screens/Auth/SignupOtpScreen";
import SignupPasswordScreen from "../screens/Auth/SignupPasswordScreen";
import CollectionsScreen from "../screens/Collections/CollectionsScreen";
import CollectionsLandingScreen from "../screens/Collections/CollectionsLandingScreen";
import CregoScoreScreen from "../screens/Home/CregoScoreScreen";
import BottomTabs from "./BottomTabs";
// import PaymentMethodScreen from "../screens/Collections/Paymentmethodscreen";
import PaymentSuccessScreen from "../screens/Collections/Paymentsuccessscreen";

export type RootStackParamList = {
  Landing: undefined;
  Login: undefined;
  Signup: undefined;
  SignupOtp: { phone: string; email: string; phoneAccountId?: string };
  SignupKyc: { phone: string; email: string; phoneAccountId: string; userId?: string };
  SignupKycAadhaarOtp: { phone: string; email: string; phoneAccountId: string; userId?: string; aadhaarRefId: string };
  SignupPassword: { phoneAccountId: string; userId?: string; cregoId?: string };
  Home: undefined;
  Collections: undefined;
  CollectionsLanding: undefined;
  CregoScore: undefined;
  PaymentMethod: {
    totalAmount: number;
    orderData: any;
    cheques: any[];
    chequeImages: { uri: string | null }[];
    numCheques: number;
    handlingFee: number;
    deliveryFee: number;
    platformFee: number;
    additionalCheques: number;
    perChequeRate: number;
    pickupDate: string;
  };
  PaymentSuccess: {
    method: string;
    paymentId: string;
    orderId: string;
    amount: number;
    pickupDate: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Landing" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Landing" component={LandingScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="SignupOtp" component={SignupOtpScreen} />
        <Stack.Screen name="SignupPassword" component={SignupPasswordScreen} />
        <Stack.Screen name="Home" component={BottomTabs} />
        <Stack.Screen name="CollectionsLanding" component={CollectionsLandingScreen} />
        <Stack.Screen name="CregoScore" component={CregoScoreScreen} />
        <Stack.Screen name="Collections" component={CollectionsScreen} />
        {/* <Stack.Screen name="PaymentMethod" component={PaymentMethodScreen} /> */}
       <Stack.Screen name="PaymentSuccess" component={PaymentSuccessScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
