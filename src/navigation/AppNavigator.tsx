import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LandingScreen from "../screens/Auth/LandingScreen";
import LoginScreen from "../screens/Auth/LoginScreen";
import SignupOtpScreen from "../screens/Auth/SignupOtpScreen";
import SignupPasswordScreen from "../screens/Auth/SignupPasswordScreen";
import CollectionsScreen from "../screens/Collections/CollectionsScreen";
import BottomTabs from "./BottomTabs";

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
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Landing" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Landing" component={LandingScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SignupOtp" component={SignupOtpScreen} />
        <Stack.Screen name="SignupPassword" component={SignupPasswordScreen} />
        <Stack.Screen name="Home" component={BottomTabs} />
        <Stack.Screen name="Collections" component={CollectionsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
