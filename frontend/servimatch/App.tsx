import * as Linking from 'expo-linking'; 
import '@expo/metro-runtime';
import {View,StyleSheet} from 'react-native';
import { GlobalAlertProvider } from './src/components/GlobalAlert';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainer, type LinkingOptions } from "@react-navigation/native";
import RootNavigator from "../servimatch/src/navigation/RootNavigator";
import "react-native-gesture-handler";
import {useAuthStore} from "./src/stores/useAuthStore";

if(typeof globalThis !=="undefined" && typeof(globalThis as any).self ==="undefined"){
    (globalThis as any).self = globalThis
}

const queryClient = new QueryClient();

function AppContent(){
  return(
<View style={styles.container}>
      <NavigationContainer documentTitle={{
        formatter:(options,route)=>{
        const tituloTela = options?.title ?? route?.name
        return tituloTela ? `${tituloTela} | ServiMatch`: 'ServiMatch'
      }
    }}
    >
        <RootNavigator/>
      </NavigationContainer>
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
 container:{
  flex:1,
  width:"100%",
  backgroundColor:'#121212'
 }
 
})  