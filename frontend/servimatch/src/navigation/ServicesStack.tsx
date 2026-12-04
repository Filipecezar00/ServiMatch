import { MeusServicos } from "../screens/services_offered/MeusServicosScreen";
import { CriarServicoScreen } from "../screens/services_offered/CriarServicoScreen";
import { EditarServico } from "../screens/services_offered/EditarServicoScreen";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ListarServicosProcurados } from "../screens/services_wanted/MeusServicosScreen";
import { CriarServicoWanted } from "../screens/services_wanted/CriarServicoScreen";
import { EditarServicoWanted } from "../screens/services_wanted/EditarServicoScreen";
import { DetalhesServico } from "../screens/services_wanted/DetalhesServicoScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { MinhasPropostas } from "../screens/exchangesProposals/listarExchangeProposalsScreen";
import { MinhasTrocas } from "../screens/exchange/MinhasTrocasScreen";
import { ChatList } from "../screens/chat/chatListScreen"
import { ChatScreen } from "../screens/chat/chatScreen"
import { Profile } from "../screens/profile/profileScreen";

export type ServiceStackOfferedParamList = {
  ListarMeusServicos: undefined;
  CriarServico: undefined;
  EditarServico: { id: number };
  Home: undefined;
};

export type ServiceStackWantedParamList = {
  ListarServicosProcurados: undefined;
  CriarServicoProcurado: undefined;
  EditarServicoProcurado: { id: number };
};

export type HomeStack = {
  Home: undefined;
  DetalhesServico: { id: number; tipo: "offered" | "wanted"; };
  Chat:{conversa_id:number}
};

export type ProposalStack = {
  MinhasPropostas: { id: number };
};

export type ExchangesStack = {
  MinhasTrocas: undefined;
};

export type ChatStack = {
  Chat:{conversa_id:number}
  ListarChat:undefined
}

export type ProfileStack = {
  Profile:{id:number}|undefined; 
  Chat:{conversa_id:number}; 
  CriarServico:undefined;
}

const Stack = createNativeStackNavigator<ServiceStackOfferedParamList>();
const Stack_Wanted = createNativeStackNavigator<ServiceStackWantedParamList>();
const Stack_Home = createNativeStackNavigator<HomeStack>();
const Proposal_stack = createNativeStackNavigator<ProposalStack>();
const Exchange_stack = createNativeStackNavigator<ExchangesStack>();
const Chat_stack = createNativeStackNavigator<ChatStack>(); 
const Profile_stack = createNativeStackNavigator<ProfileStack>(); 

export function ServicesOfferedStack() {
  return (
    <Stack.Navigator initialRouteName="ListarMeusServicos" screenOptions={{headerShown:false}}>
      <Stack.Screen component={CriarServicoScreen} name="CriarServico" />
      <Stack.Screen component={MeusServicos} name="ListarMeusServicos" />
      <Stack.Screen component={EditarServico} name="EditarServico" />
      <Stack.Screen component={HomeScreen} name="Home" />
    </Stack.Navigator>
  );
}

export function ServicesWantedStack() {
  return (
    <Stack_Wanted.Navigator initialRouteName="ListarServicosProcurados" screenOptions={{headerShown:false}}>
      <Stack_Wanted.Screen
        component={CriarServicoWanted}
        name="CriarServicoProcurado"
      />
      <Stack_Wanted.Screen
        component={EditarServicoWanted}
        name="EditarServicoProcurado"
      />

      <Stack_Wanted.Screen
        component={ListarServicosProcurados}
        name="ListarServicosProcurados"
      />
    </Stack_Wanted.Navigator>
  );
}

export function HomeScreenStack() {
  return (
    <Stack_Home.Navigator initialRouteName="Home" screenOptions={{headerShown:false}}>
      <Stack_Home.Screen component={HomeScreen} name="Home" />
      <Stack_Home.Screen component={DetalhesServico} name="DetalhesServico" />
      <Stack_Home.Screen component={ChatScreen} name="Chat"/>
    </Stack_Home.Navigator>
  );
}

export function ProposalsStack() {
  return (
    <Proposal_stack.Navigator initialRouteName="MinhasPropostas" screenOptions={{headerShown:false}}>
      <Proposal_stack.Screen
        component={MinhasPropostas}
        name="MinhasPropostas"
      />
    </Proposal_stack.Navigator>
  );
}

export function Exchanges_stack() {
  return (
    <Exchange_stack.Navigator initialRouteName="MinhasTrocas"screenOptions={{headerShown:false}}>
      <Exchange_stack.Screen component={MinhasTrocas} name="MinhasTrocas" />
    </Exchange_stack.Navigator>
  );
}

export function Chat_Stack(){
  return(
    <Chat_stack.Navigator initialRouteName="ListarChat" screenOptions={{headerShown:false}}>
      <Chat_stack.Screen component={ChatScreen} name="Chat"/>
      <Chat_stack.Screen component={ChatList} name="ListarChat"/>
    </Chat_stack.Navigator>
  )
}

export function Profile_Stack(){
  return(
    <Profile_stack.Navigator initialRouteName="Profile" screenOptions={{headerShown:false}}>
      <Profile_stack.Screen component={Profile} name="Profile"/>
      <Profile_stack.Screen component={ChatScreen} name="Chat"/>
      <Profile_stack.Screen component={CriarServicoScreen} name="CriarServico"/>
    </Profile_stack.Navigator>
  )
}