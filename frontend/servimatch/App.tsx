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

const linking: LinkingOptions<any> = {
  prefixes:[
     Linking.createURL('/'),
    'https://servimatch.vercel.app',
    'servimatch://'
  ],
  config:{
    screens:{
      Auth:{
        screens:{
          Login:'login',
          Register:'register',
        },
      },
      App:{
        screens:{
          HomeStack:{
          screens:{
            Home:'home',
            DetalhesServico:'detalhes-servico/:id/:tipo',
            Chat: 'home-chat/:conversa_id',
          },
        },
        MeusServicosOffered:{
          screens:{
            ListarMeusServicos:'meus-servicos-oferecidos',
            CriarServico: 'criar-servico',
            EditarServico: 'editar-servico/:id',
            Home: 'home-interna',
          },
        },
        MeusServicosWanted: {
            screens: {
              ListarServicosProcurados: 'meus-servicos-desejados',
              CriarServicoProcurado: 'criar-servico-desejado',
              EditarServicoProcurado: 'editar-servico-desejado/:id',
            },
          },
        ProposalStack: {
            screens: {
              MinhasPropostas: 'minhas-propostas',
            },
          },
        ExchangesStack: {
            screens: {
              MinhasTrocas: 'minhas-trocas',
            },
          },
         ProfileStack:{
          screens:{
            Profile:'perfil/:id?',
            Chat: 'profile-chat/:conversa_id',
            CriarServico: 'profile-criar-servico',
           },
         },
         ChatStack:{
          screens:{
            ListarChat: 'conversas',
            Chat: 'chat/:conversa_id',
          },
         },
      },
    },
  },
},
};

const queryClient = new QueryClient();

function AppContent(){
  const token = useAuthStore((state)=>state.token);
  const isLoggedIn = !!token;

  return(
<View style={styles.container}>
      <NavigationContainer linking={linking}>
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
