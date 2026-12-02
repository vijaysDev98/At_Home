import React from 'react';
import { Platform } from 'react-native';
import {
  NavigationContainer,
  NavigatorScreenParams,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/auth/Login';
import PostLoginWelcomeScreen from '../screens/auth/PostLoginWelcomeScreen';
import WelcomeScreen from '../screens/auth/AuthWelcome';
import ProfessionalStatusScreen from '../screens/auth/ProfessionalStatusScreen';
import RegisterScreen from '../screens/auth/Register';
import DoctorRegisteredScreen from '../screens/auth/DoctorRegisteredScreen';
import RegisterSuccess from '../screens/auth/RegisterSuccess';
import ForgotPassword from '../screens/auth/ForgotPassword';
import OtpVerification from '../screens/auth/OtpVerification';
import ResetPassword from '../screens/auth/ResetPassword';
import SplashScreen from '../screens/SplashScreen';
import BottomTabs, { BottomTabParamList } from './DoctorBottomTabs';
import DoctorNotification from '../screens/doctor/notifications/DoctorNotification';
import CreateRequest from '../screens/doctor/createRequest/createRequest';
import CreateRequestStep2 from '../screens/doctor/createRequest/createRequestStep2';
import CreateRequestStep3 from '../screens/doctor/createRequest/createRequestStep3';
import AddPatient from '../screens/doctor/patients/AddPatient';
import PatientDetail from '../screens/doctor/patients/PatientDetail';
import ProviderBottomTabs, {
  ProviderBottomTabParamList,
} from './ProviderBottomTabs';
import ProviderAvailableRequests from '../screens/provider/request/AvailableRequest';
import ProviderRequests from '../screens/provider/request/ProviderRequests';
import ServiceCompletedScreen from '../screens/provider/forms/ServiceCompleted';
import NavigationService from './NavigationService';
import { SCREENS } from './routes';
import FormsScreen from '../screens/doctor/forms/FormsScreen';
import ProviderFormScreen from '../screens/provider/forms/ProviderFormScreen';
import FormReviewScreen from '../screens/doctor/forms/FormReviewScreen';
import EditProviderProfile from '../screens/provider/profile/editProviderProfile';
import DoctorList from '../screens/provider/doctorList/DoctorList';
import PdfViewerScreen from '../screens/common/PdfViewerScreen';
import ServiceDetailScreen from '../screens/doctor/home/ServiceDetailScreen';
import DoctorHomeServicesScreen from '../screens/doctor/home/DoctorHomeServicesScreen';
import OrderAmbulanceScreen from '../screens/doctor/home/OrderAmbulanceScreen';
import ProviderNotification from '../screens/provider/notification/ProviderNotification';
import ProvidersCallList from '../screens/doctor/providers/ProvidersCallList';
import ProviderDetailScreen from '../screens/doctor/providers/ProviderDetailScreen';
import type { Provider } from '../screens/doctor/providers/providerTypes';
import CreateDischargeRequestScreen from '../screens/doctor/discharge/CreateDischargeRequestScreen';
import ProviderPreRequestDetailScreen from '../screens/provider/request/ProviderPreRequestDetailScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import ChatListScreen from '../screens/chat/ChatListScreen';
import ChatPeerProfileScreen from '../screens/chat/ChatPeerProfileScreen';
import PharmacyAiChatScreen from '../screens/doctor/ai/PharmacyAiChatScreen';
import HealthcareImpactDetailScreen from '../screens/doctor/home/HealthcareImpactDetailScreen';
import MyInternsScreen from '../screens/doctor/profile/MyInternsScreen';
import InternFormsScreen from '../screens/doctor/profile/InternFormsScreen';

export type RootStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  Login: undefined;
  PostLoginWelcome: { targetScreen?: any } | undefined;
  ProfessionalStatus: undefined;
  Register:
    | {
        userType?: 'doctor' | 'medicalResident' | 'careCoordinator';
        isEdit?: boolean;
        userData?: any;
      }
    | undefined;
  DoctorRegistered: undefined;
  RegisterSuccess: { isIntern?: boolean } | undefined;
  ForgotPassword: undefined;
  Alerts: undefined;
  ProvidersCallList: undefined;
  ProviderDetail: { provider: Provider; hideFooterActions?: boolean };
  OrderAmbulance:
    | { category?: 'ambulance' | 'liberalNursing' }
    | undefined;
  OtpVerification: { email?: string; isForgotPassword?: boolean } | undefined;
  ResetPassword:
  | {
    email?: string;
    otp?: string;
    resetToken?: string;
    isChangePassword?: boolean;
  }
  | undefined;
  DoctorNotification: undefined;
  CreateRequest: undefined;
  CreateDischargeRequest: { request?: any; isEdit?: boolean } | undefined;
  DoctorRequest: undefined;
  CreateRequestStep2: {
    patientId?: string;
    doctorId?: string;
    selectedDoctor?: any;
  } | undefined;
  CreateRequestStep3: {
    selected?: any;
    patientId?: string;
    doctorId?: string;
    selectedDoctor?: any;
    initialData?: any;
    requestStatus?: string;
  } | undefined;
  Forms_Screen: undefined;
  ProviderFormScreen: undefined;
  FormReviewScreen: { request: any } | undefined;
  DoctorBottomTabs: NavigatorScreenParams<BottomTabParamList> | undefined;
  ProviderBottomTabs:
  | NavigatorScreenParams<ProviderBottomTabParamList>
  | undefined;
  ProviderAvailableRequests: undefined;
  ProviderRequests: undefined;
  AddPatient: undefined;
  PatientDetail: undefined;
  EditProviderProfile: undefined;
  DoctorList: undefined;
  ServiceCompleted: {
    patientName?: string;
    requestId?: string;
    serviceType?: string;
    duration?: string;
    doctorName?: string;
    completedDate?: string;
  };
  PdfViewer: {
    pdfUrl?: string;
    signedPdfUrl?: string | null;
    title?: string;
    requestId?: string;
  };
  ServiceScreen: {
    selectedService?: any;
    serviceId?: string;
  } | undefined;
  DoctorHomeServices: undefined;
  ProviderPreRequestDetail: {
    request?: any;
    action?: string;
  } | undefined;
  Chat: {
    serviceRequestId?: string;
    conversationId?: string;
    requestIdLabel?: string;
    peerName?: string;
    peerProfileImg?: string | null;
    peerPhone?: string;
    peerCountry?: string;
    peerUserId?: string;
  };
  ChatList: undefined;
  ChatPeerProfile: {
    conversationId?: string;
    peerName?: string;
    peerProfileImg?: string | null;
    peerPhone?: string | null;
    peerCountry?: string | null;
    peerUserId?: string;
  };
  PharmacyAiChat: undefined;
  HealthcareImpact: undefined;
  MyInterns: undefined;
  InternForms: {
    internId: string;
    internName?: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigation() {
  return (
    <NavigationContainer
      ref={navigationRef => {
        NavigationService.setTopLevelNavigator(navigationRef);
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
        initialRouteName={SCREENS.SPLASH}
      >
        <Stack.Screen
          name={SCREENS.SPLASH}
          component={SplashScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.WELCOME}
          component={WelcomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.LOGIN}
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.POST_LOGIN_WELCOME}
          component={PostLoginWelcomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROFESSIONAL_STATUS}
          component={ProfessionalStatusScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.REGISTER}
          component={RegisterScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.DOCTOR_REGISTERED}
          component={DoctorRegisteredScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.REGISTER_SUCCESS}
          component={RegisterSuccess}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.FORGOT_PASSWORD}
          component={ForgotPassword}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.OTP_VERIFICATION}
          component={OtpVerification}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.RESET_PASSWORD}
          component={ResetPassword}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.DOCTOR_NOTIFICATION}
          component={DoctorNotification}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.ALERTS}
          component={ProviderNotification}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CREATE_REQUEST}
          component={CreateRequest}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CREATE_DISCHARGE_REQUEST}
          component={CreateDischargeRequestScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.FORMS_SCREEN}
          component={FormsScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_FORMS_SCREEN}
          component={ProviderFormScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.FORM_REVIEW_SCREEN}
          component={FormReviewScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CREATE_REQUEST_STEP2}
          component={CreateRequestStep2}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CREATE_REQUEST_STEP3}
          component={CreateRequestStep3}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.DOCTOR_BOTTOM_TABS}
          component={BottomTabs}
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_BOTTOM_TABS}
          component={ProviderBottomTabs}
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_AVAILABLE_REQUESTS}
          component={ProviderAvailableRequests}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_REQUESTS}
          component={ProviderRequests}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.ADD_PATIENT}
          component={AddPatient}
        // options={{ title: 'Add Patient' }}
        />
        <Stack.Screen
          name={SCREENS.PATIENT_DETAIL}
          component={PatientDetail}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ServiceCompleted"
          component={ServiceCompletedScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="EditProviderProfile"
          component={EditProviderProfile}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.DOCTOR_LIST}
          component={DoctorList}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PDF_VIEWER}
          component={PdfViewerScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.SERVICE_SCREEN}
          component={ServiceDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.DOCTOR_HOME_SERVICES}
          component={DoctorHomeServicesScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDERS_CALL_LIST}
          component={ProvidersCallList}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_DETAIL}
          component={ProviderDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.ORDER_AMBULANCE}
          component={OrderAmbulanceScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PROVIDER_PRE_REQUEST_DETAIL}
          component={ProviderPreRequestDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CHAT}
          component={ChatScreen}
          options={{
            headerShown: false,
            ...(Platform.OS === 'android'
              ? { androidKeyboardInputMode: 'adjustResize' as const }
              : {}),
          }}
        />
        <Stack.Screen
          name={SCREENS.CHAT_LIST}
          component={ChatListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.CHAT_PEER_PROFILE}
          component={ChatPeerProfileScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.PHARMACY_AI_CHAT}
          component={PharmacyAiChatScreen}
          options={{
            headerShown: false,
            ...(Platform.OS === 'android'
              ? { androidKeyboardInputMode: 'adjustResize' as const }
              : {}),
          }}
        />
        <Stack.Screen
          name={SCREENS.HEALTHCARE_IMPACT}
          component={HealthcareImpactDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.MY_INTERNS}
          component={MyInternsScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name={SCREENS.INTERN_FORMS}
          component={InternFormsScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
