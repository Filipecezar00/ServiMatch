import { AppStackParamList } from "../types/types";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HomeScreen } from "../screens/HomeScreen";
import { CriarServicoScreen } from "../screens/services_offered/CriarServicoScreen";
import { MeusServicos } from "../screens/services_offered/MeusServicosScreen";
import { CriarServicoWanted } from "../screens/services_wanted/CriarServicoScreen";
import { EditarServicoWanted } from "../screens/services_wanted/EditarServicoScreen";
import { ListarServicosProcurados } from "../screens/services_wanted/MeusServicosScreen";
import { DetalhesServico } from "../screens/services_wanted/DetalhesServicoScreen";
import { MinhasPropostas } from "../screens/exchangesProposals/listarExchangeProposalsScreen";
import { MinhasTrocas } from "../screens/exchange/MinhasTrocasScreen";
import { Profile } from "../screens/profile/profileScreen";
import {ChatScreen} from "../screens/chat/chatScreen"
import {ChatList} from "../screens/chat/chatListScreen"
const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Home" screenOptions={{headerShown:false,contentStyle:{backgroundColor:'#1f2927'}}}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="CriarServico" component={CriarServicoScreen} />
      <Stack.Screen name="ListarMeusServicos" component={MeusServicos} />
      <Stack.Screen
        name="CriarServicoProcurado"
        component={CriarServicoWanted}
      />
      <Stack.Screen
        name="EditarServicoProcurado"
        component={EditarServicoWanted}
      />
      <Stack.Screen
        name="ListarServicosProcurados"
        component={ListarServicosProcurados}
      />
      <Stack.Screen name="DetalhesServico" component={DetalhesServico} />
      <Stack.Screen name="MinhasPropostas" component={MinhasPropostas} />
      <Stack.Screen name="MinhasTrocas" component={MinhasTrocas} />
      <Stack.Screen name="Profile" component={Profile}  options={{headerShown:false}}/>
      <Stack.Screen name="Chat" component={ChatScreen}/>
      <Stack.Screen name="ListarChat" component={ChatList}/>
    </Stack.Navigator>
  );
}
