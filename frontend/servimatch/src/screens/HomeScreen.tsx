import { useQuery } from "@tanstack/react-query";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  FlatList,
  TextInput,
  StyleSheet,
  Platform,
  useWindowDimensions
} from "react-native";
import {useAppTheme} from "../styles/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, CompositeNavigationProp} from "@react-navigation/native";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useEffect, useState } from "react";
import { listarCategorias } from "../api/serviceWanted";
import { BuscarServicoWanted } from "../api/serviceWanted";
import { BuscarServicoOffered } from "../api/serviceOffered";
import { ServicoHome } from "../types/service";
import { useAuthStore } from "../stores/useAuthStore";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HomeStack } from "../navigation/ServicesStack";
export function HomeScreen() {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  const {width} = useWindowDimensions();
  const isDesktop = Platform.OS === "web" && width >= 768
  const numColumns = width >= 1100 ? 3 : width >= 768 ? 2 : 1;

  type HomeScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStack,"Home">,
  DrawerNavigationProp<any>
  >

  const {
    data: categorias,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["ListarCategorias"],
    queryFn: listarCategorias,
  });
  const [termoBusca, setTermoBusca] = useState("");
  const [categoriaSelecionadaId, setCategoriaSelecionadaId] = useState<
    number | null
  >(null);
  const [termoDebounced, setTermoDebounced] = useState("");
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const logout = useAuthStore((state) => state.logout);
  useEffect(() => {
    const temporizador_debounce = setTimeout(() => {
      setTermoDebounced(termoBusca);
    }, 400);
    return () => {
      clearTimeout(temporizador_debounce);
    };
  }, [termoBusca]);

  const { data: servicosWanted, isLoading: isLoadingWanted,isError:isErrorWanted,error:errorWanted, refetch:refetchServicos } = useQuery({
    queryKey: [
      "listarServicosProcurados",
      termoDebounced,
      categoriaSelecionadaId,
    ],
    queryFn: () => BuscarServicoWanted(termoDebounced, categoriaSelecionadaId),
  });

  const {data:servicosOffered,isLoading:isLoadingOffered,isError:isErrorOffered,error:errorOffered} = useQuery({
    queryKey:["listarServicosOferecidos",termoDebounced,categoriaSelecionadaId],
    queryFn: () => BuscarServicoOffered(termoDebounced,categoriaSelecionadaId),
  })

  const servicos:ServicoHome[] = [
    ...(servicosOffered ?? []).map((servico)=>({
      ...servico,
      tipo:"offered" as const,
    })),
    ...(servicosWanted??[]).map((servico)=>({
        ...servico,
      tipo:"wanted" as const,
    })),
  ]

  const isLoadingServicos  = isLoadingWanted || isLoadingOffered
  const isErrorServicos = isErrorWanted || isErrorOffered
  const errorServicos = errorWanted ?? errorOffered

  const handleOptionsDetails = (id: number,tipo:"offered" | "wanted") => {
    console.log("ID do serviço selecionado:",id); 
    console.log("Estado da navegação na Home:",navigation.getState()); 
    console.log("Navegador pai da Home:",navigation.getParent()?.getState()); 
    navigation.navigate("DetalhesServico", { id,tipo });
  };

  if (isLoading) {
    return <ActivityIndicator />;
  }

  if (isError) {
    return (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{error.message}</Text>
        <Pressable onPress={logout} style={styles.btnRefetch}>
          <Text style={styles.textLink}>Deslogar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      key={numColumns}
      numColumns={numColumns}
      contentContainerStyle={styles.conteudoLista}
      data={servicos}
      columnWrapperStyle={numColumns > 1 ? styles.linhaGrid : undefined}
      keyExtractor={(item) => item?.id?.toString()}
      style={styles.listaPrincipal}
      ListEmptyComponent={() => {
          return isLoadingServicos ? (
          <ActivityIndicator size="large" color={theme.colors.primary}/>
        ) : isErrorServicos ?(
          <Text style={styles.errorText}>
            {errorServicos?.message ?? "Erro ao carregar serviços"}
          </Text>
        ) :(
          <Text style={styles.errorText}>Não encontramos serviços com esses filtros</Text>
        )
      }}
      ListHeaderComponent={
        <View style={styles.containerBusca}>
          {!isDesktop&&(
            <View style={styles.containerMenu}>
              <Pressable onPress={()=>navigation.openDrawer()} style={styles.menu}>
                <MaterialCommunityIcons name="menu" size={24} color={theme.colors.textPrimary}/>
              </Pressable>
            </View>
          )}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>ServiMatch</Text>
            <Text style={styles.subtitle}>Encontre o serviço certo para você</Text>
            {Platform.OS === 'web' &&(
              <Pressable onPress={()=>refetchServicos()} style={{cursor:'pointer'} as any}>
                <MaterialCommunityIcons name="refresh" size={20} color={theme.colors.primary}/>    
              </Pressable>
            )}
          </View>
            <View style={styles.containerInput}>
            <TextInput
              placeholder="Procurar Serviço"
              placeholderTextColor={theme.colors.textSecondary}
              value={termoBusca}
              onChangeText={setTermoBusca}
              style={styles.inputPesquisa}
            ></TextInput>
            <MaterialCommunityIcons name="magnify" size={24} style={styles.iconeLupa} color={theme.colors.textPrimary}/>
          </View>

          <FlatList
            data={categorias}
            horizontal={true}
            keyExtractor={(item) =>
              item?.id?.toString()
            }
            renderItem={({ item }) => {
              const isSelected = Number(categoriaSelecionadaId) === item.id;
              return (
                <View
                 style={styles.containerCategorias}
                >
                  <View style={styles.listaCategorias}>
                   <Pressable
                    onPress={() =>
                      Number(categoriaSelecionadaId) === Number(item.id)
                        ? setCategoriaSelecionadaId(null)
                        : setCategoriaSelecionadaId(item.id)
                    }
                    style={[styles.botaoCategoria, isSelected && styles.botaoCategoriaSelecionada]}
                  >
                    <Text style={[styles.nomeCategoria, isSelected && styles.nomeCategoriaSelecionada]}>{item.nome}</Text>
                  </Pressable>
                  </View>
  
                </View>
              );
            }}
          />
          <Text style={styles.subtitleServicos}>Serviços localizados:</Text>
        </View>
      }
      renderItem={({ item }) => {
        return (
          <Pressable
            style={({ pressed }) => [styles.containerServico, pressed && styles.servicoPressionado,]}
            onPress={() => handleOptionsDetails(item.id,item.tipo)}
            accessibilityRole="button"
            accessibilityLabel={`Ver detalhes do serviço ${item.titulo}`}
          >
              <View style={styles.textoServico}>
                <Text style={styles.tituloServico}>{item.titulo}</Text>
                <Text style={styles.descricao}>{item.descricao}</Text>
                <Text style={styles.tipoServico}>
                  {item.tipo === "offered" ? "SERVIÇO OFERECIDO":"SERVIÇO PROCURADO"}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.textSecondary}/>
          </Pressable>
        );
      }}
      horizontal={false}
      showsHorizontalScrollIndicator={false}
    />
  );
}

const createStyles = (theme:ReturnType<typeof useAppTheme>)=>
StyleSheet.create({
containerBusca:{
paddingHorizontal:theme.spacing.lg, 
paddingTop:theme.spacing.xl, 
paddingBottom:theme.spacing.md
}, 
containerInput:{
flexDirection:'row',
alignItems:'center', 
backgroundColor:theme.colors.surface, 
borderWidth:1,
borderColor:theme.colors.border,
borderRadius:theme.borderRadius.md,
paddingHorizontal:theme.spacing.md,
minHeight:52,
marginBottom:theme.spacing.lg,
...(Platform.OS === "web" && {
  boxShadow:'0px 4px 12px rgba(0,0,0,0.1)',
})
}, 
inputPesquisa:{
paddingVertical:theme.spacing.md,
color:theme.colors.textPrimary, 
fontSize:16,
flex:1
},
conteudoLista:{
width:'100%',
maxWidth:1200,
alignSelf:'center',
paddingBottom:theme.spacing.xl
},
linhaGrid:{
gap:theme.spacing.md,
paddingHorizontal:theme.spacing.lg
},
iconeLupa:{
paddingLeft:theme.spacing.sm
}, 
headerContainer:{
alignItems:"center", 
marginBottom:theme.spacing.xl
},
containerMenu:{
alignItems:"flex-start",
marginBottom:theme.spacing.sm,
marginTop:-theme.spacing.md
},  
menu:{
padding:4
},
title:{
fontSize:32, 
fontWeight:"700", 
color:theme.colors.primary, 
textAlign:'center', 
marginBottom:theme.spacing.sm
},
subtitle:{
  fontSize:15,
  color:theme.colors.textSecondary, 
  textAlign:'center', 
  lineHeight:22,
  maxWidth:300
},
subtitleServicos:{
  fontSize:18,
  fontWeight:"700",
  color:theme.colors.textPrimary,
  marginTop:theme.spacing.lg,
  marginBottom:theme.spacing.sm, 
},
containerCategorias:{
marginRight:theme.spacing.sm
},
botaoCategoria:{
alignItems:"center",
justifyContent:"center", 
paddingHorizontal:theme.spacing.md,
paddingVertical:theme.spacing.sm,
borderRadius:theme.borderRadius.md,
borderWidth:1,
borderColor:theme.colors.border,
backgroundColor:theme.colors.surface

}, 
nomeCategoria:{
color:theme.colors.textPrimary,
fontSize:14,
fontWeight:"600"
}, 
containerServico:{
backgroundColor:theme.colors.surface,
borderRadius:theme.borderRadius.lg,
padding:theme.spacing.lg,
borderWidth:1, 
borderColor:theme.colors.border,
marginHorizontal:Platform.OS === "web" ? 0 : theme.spacing.lg,
marginBottom:theme.spacing.md, 
flexDirection:"row", 
alignItems:"center", 
justifyContent:"space-between",
flex:1,
minHeight:140,
}, 
tituloServico:{
fontSize:16,
fontWeight:"700", 
color:theme.colors.textPrimary,
marginBottom:theme.spacing.xs,
}, 
descricao:{
fontSize:14,
color:theme.colors.textSecondary,
lineHeight:21,
},
servicoPressionado:{
opacity:0.75,
}, 
botaoCategoriaSelecionada:{
backgroundColor:theme.colors.primary,
borderColor:theme.colors.primary
}, 
nomeCategoriaSelecionada:{
color:theme.colors.surface
},
listaCategorias:{
  paddingVertical:theme.spacing.sm, 
  alignItems:'center'
}, 
textoServico:{
flex:1,
flexShrink:1,
marginRight:theme.spacing.sm
},
errorBox:{
alignItems:"center", 
justifyContent:"center", 
padding:theme.spacing.xl
},  
errorText:{
  color:theme.colors.textSecondary, 
  fontSize:14,
  lineHeight:21,
  textAlign:"center"
},
btnRefetch:{
  backgroundColor:theme.colors.primary, 
  paddingHorizontal:theme.spacing.lg,
  paddingVertical:theme.spacing.md, 
  borderRadius:theme.spacing.md, 
  marginTop:theme.spacing.sm, 
}, 
textLink:{
  color:theme.colors.surface,
  fontWeight:"700", 
  fontSize:14
},
listaPrincipal:{
  flex:1,
  backgroundColor:theme.colors.background
},
tipoServico:{
  fontSize:11,
  fontWeight:"700",
  color:theme.colors.primary,
  marginTop:theme.spacing.sm
}
})