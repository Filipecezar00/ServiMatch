import '@expo/metro-runtime';
import { LogBox,View,StyleSheet,Platform } from 'react-native';

if(typeof globalThis !=="undefined" && typeof(globalThis as any).self ==="undefined"){
    (globalThis as any).self = globalThis
}


import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainer } from "@react-navigation/native";
import RootNavigator from "../servimatch/src/navigation/RootNavigator";
import "react-native-gesture-handler";

const queryClient = new QueryClient();
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <View style={styles.outercontainer}>
     <View style={styles.appcontainer}>
       <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
       </View>
    </View>
  </QueryClientProvider>
  );
}


const styles = StyleSheet.create({
  outercontainer:{
    flex:1,
    alignItems:'center',
    justifyContent:'center',
  },
  appcontainer:{
    flex:1,
    width:'100%',
    ...(Platform.OS ==='web' && {
      maxWidth:480,
      
    }),
    overflow:'hidden',
  }
})  
