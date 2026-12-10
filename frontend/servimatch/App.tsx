import '@expo/metro-runtime';
import { LogBox,View,StyleSheet,Platform } from 'react-native';
import { GlobalAlertProvider } from './src/components/GlobalAlert';

if(typeof globalThis !=="undefined" && typeof(globalThis as any).self ==="undefined"){
    (globalThis as any).self = globalThis
}


import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainer } from "@react-navigation/native";
import RootNavigator from "../servimatch/src/navigation/RootNavigator";
import "react-native-gesture-handler";
import {useAuthStore} from "./src/stores/useAuthStore";

const queryClient = new QueryClient();

function AppContent(){
  const token = useAuthStore((state)=>state.token);
  const isLoggedIn = !!token;

  return(
<View style={styles.outercontainer}>
  <View style={[styles.appcontainer,isLoggedIn && styles.appcontainerFull]}>
      <NavigationContainer>
        <RootNavigator/>
      </NavigationContainer>
    </View>
  </View>
  )
}
export default function App() {
  return (
<GlobalAlertProvider>
    <QueryClientProvider client={queryClient}>
      <AppContent/>
    </QueryClientProvider>
</GlobalAlertProvider>
  );
}


const styles = StyleSheet.create({
  outercontainer:{
    flex:1,
    backgroundColor:Platform.OS === 'web' ? '#121212' : '#1f2927',
    alignItems:'center',
    justifyContent:'center',
  },
  appcontainer:{
    flex:1,
    width:'100%',
    ...(Platform.OS ==='web' && {
      maxWidth:480,
      backgroundColor:'#1f2937',
      boxShadow:'0px 0px 30px rgba(0,0,0,0.8)',
      borderLeftWidth:1,
      borderRightWidth:1,
      borderColor:'#333',
      overflow:'hidden',
    }),
  },
  appcontainerFull:{
    ...(Platform.OS ==='web' && {
      maxWidth:'100%',
      borderLeftWidth:0,
      borderRightWidth:0,
      boxShadow:'none',
    }),
  }
})  
