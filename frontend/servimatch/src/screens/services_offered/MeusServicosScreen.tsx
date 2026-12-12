import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listaMeusServicos,
  editarStatusServico,
} from "../../api/serviceOffered";
import {
  View,
  ActivityIndicator,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  Platform,
  useWindowDimensions
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ServiceStackOfferedParamList } from "../../navigation/ServicesStack";
import { CompositeNavigationProp } from "@react-navigation/native";
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { useGlobalAlert } from "../../components/GlobalAlert";

export function MeusServicos() {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { showAlert } = useGlobalAlert();
  const { width } = useWindowDimensions();
  
  const numColumns = width >= 1100 ? 3 : width >= 768 ? 2 : 1;
  const isDesktop = Platform.OS === "web" && width >= 768;

  type ListarServicosNavigationProp = CompositeNavigationProp<
    NativeStackNavigationProp<
      ServiceStackOfferedParamList,
      "ListarMeusServicos"
    >,
    DrawerNavigationProp<any>
  >;

  const navigation = useNavigation<ListarServicosNavigationProp>();
  const queryClient = useQueryClient();

  const {
    data: servicos = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching
  } = useQuery({
    queryKey: ["Meus-servicos"],
    queryFn: () => listaMeusServicos(),
  });

  const { mutate } = useMutation({
    mutationFn: editarStatusServico,
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ["Meus-servicos"] });
      showAlert({ title: "Sucesso", message: "Status do serviço atualizado!", type: "success" });
    },
    onError(erro: any) {
      showAlert({ title: "Erro ao editar status", message: erro.message, type: "error" });
    },
  });

  const handleSubmit = (id: number, statusAtual: boolean) => {
    mutate({ id, ativo: !statusAtual });
  };

  return (
    <View style={styles.container}>
      {!isDesktop && (
        <View>
          <Pressable 
            onPress={() => navigation.openDrawer()} 
            style={({ pressed }) => [
              styles.menu,
              pressed && Platform.OS === 'web' && { opacity: 0.7 },
              Platform.OS === 'web' && { cursor: 'pointer' } as any
            ]}
          >
            <MaterialCommunityIcons name="menu" size={24} color={theme.colors.textPrimary} />
          </Pressable>
        </View>
      )}
     
      <View style={styles.containerCriarServico}>
        <Pressable 
          onPress={() => navigation.navigate("CriarServico")} 
          style={({ pressed }) => [
            styles.botaoCriar,
            pressed && Platform.OS === 'web' && { opacity: 0.9 },
            Platform.OS === 'web' && { cursor: 'pointer' } as any
          ]} 
          accessibilityRole="button" 
          accessibilityLabel="Criar novo serviço"
        >
          <MaterialCommunityIcons name="plus" size={18} color={theme.colors.surface} />
          <Text style={styles.textCriarServico}>Criar novo serviço</Text>
        </Pressable>
      </View>

      {isError && (
        <View style={styles.erroBox}>
          <Text style={styles.textError}>Erro ao realizar operação</Text>
          <Pressable 
            onPress={() => refetch()} 
            style={({ pressed }) => [
              styles.buttonRefetch,
              pressed && Platform.OS === 'web' && { opacity: 0.9 },
              Platform.OS === 'web' && { cursor: 'pointer' } as any
            ]}
          >
            <Text style={styles.textTentarNovamente}>Tentar Novamente</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.containerHeader}>
        <Text style={styles.titleHeader}>Serviços Oferecidos</Text>
        <Text style={styles.descriptionHeader}>Seus serviços oferecidos ficam aqui!</Text>
        {Platform.OS === "web" &&(
          <Pressable onPress={()=>refetch()} disabled={isFetching} style={{cursor:isFetching ? 'default':'pointer'} as any}>
            {isFetching ?(
              <ActivityIndicator size="small" color={theme.colors.primary}/>
            ):(
              <MaterialCommunityIcons name="refresh" size={20} color={theme.colors.primary}/>
            )}
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : (
        <View style={styles.listacontainer}>
          <FlatList
            key={numColumns}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? styles.linhaGrid : undefined}
            data={servicos}
            keyExtractor={(servico) => servico.id.toString()}
            refreshing={isLoading}
            onRefresh={refetch}
            ListEmptyComponent={
              <Text style={styles.textInformation}>Você ainda não possui nenhum serviço cadastrado!</Text>
            }
            renderItem={({ item }) => (
              <View style={styles.cardMeusServicos}>
                <Text style={styles.titulo}>{item.titulo}</Text>
                <Text style={styles.descricao}>{item.descricao}</Text>
                
                <View style={[styles.statusContainer, item.ativo ? styles.statusContainerAtivo : styles.statusContainerInativo]}>
                  <Text style={[styles.statusAtual, item.ativo ? styles.ativo : styles.inativo]}>Status Atual: {item.ativo ? "Ativo" : "Inativo"}</Text>
                </View>
                
                <View style={styles.containerBtns}>
                  <Pressable 
                    onPress={() => handleSubmit(item.id, item.ativo)} 
                    style={({ pressed }) => [
                      styles.btnStatus,
                      pressed && Platform.OS === 'web' && { opacity: 0.9 },
                      Platform.OS === 'web' && { cursor: 'pointer' } as any
                    ]} 
                    accessibilityRole="button" 
                    accessibilityLabel={item.ativo ? "Desativar servico" : "Ativar servico"}
                  >
                    <Text style={styles.buttonText}>
                      {item.ativo ? "Desativar serviço" : "Ativar serviço"}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => navigation.navigate("EditarServico", { id: item.id })}
                    style={({ pressed }) => [
                      styles.btnEditar,
                      pressed && Platform.OS === 'web' && { opacity: 0.9 },
                      Platform.OS === 'web' && { cursor: 'pointer' } as any
                    ]}
                  >
                    <Text style={styles.buttonTextEditar}>Editar Serviço</Text>
                    <MaterialCommunityIcons name="pencil" size={18} color={theme.colors.primaryDark} />
                  </Pressable>
                </View>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      flex: 1, 
      backgroundColor: theme.colors.background, 
      padding: theme.spacing.lg,
      width: '100%',
      maxWidth: 1200,
      alignSelf: 'center'
    },
    listacontainer: {
      flex: 1,
    },
    containerCriarServico: {}, 
    linhaGrid: {
      gap: theme.spacing.md
    },
    botaoCriar: {
      flexDirection: "row",
      gap: theme.spacing.xs,
      paddingBottom: theme.spacing.xs,
      backgroundColor: theme.colors.primary, 
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      justifyContent: "center",
      alignItems: "center",
      borderRadius: theme.spacing.xs,
      marginBottom: theme.spacing.xl
    }, 
    textCriarServico: {
      textAlign: "center",
      fontSize: 14,
      color: theme.colors.surface,
      paddingVertical: theme.spacing.xs,
      fontWeight: "600"
    }, 
    erroBox: {
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      marginBottom: theme.spacing.md
    }, 
    textError: {
      color: theme.colors.error,
      fontSize: 16,
      fontWeight: "500",
      textAlign: "center"
    }, 
    buttonRefetch: {
      alignItems: "center",
      backgroundColor: theme.colors.primary, 
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md, 
      borderRadius: theme.spacing.md, 
      marginTop: theme.spacing.md, 
    }, 
    textTentarNovamente: {
      color: theme.colors.surface,
      fontWeight: "600"
    }, 
    textInformation: {
      color: theme.colors.primary,
      textAlign: "center"
    }, 
    cardMeusServicos: {
      flexDirection: "column", 
      paddingHorizontal: theme.spacing.md, 
      paddingVertical: theme.spacing.md, 
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.spacing.md,
      marginBottom: theme.spacing.md,
      flex: 1,
      minHeight: 180
    }, 
    titulo: {
      fontSize: 20, 
      fontWeight: "600",
      color: theme.colors.textPrimary,
      marginBottom: theme.spacing.xs
    }, 
    descricao: {
      fontSize: 14, 
      fontWeight: "400", 
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.sm,
      flex: 1
    }, 
    statusAtual: {
      fontWeight: "600",
      fontSize: 13
    },
    ativo: {
      color: theme.colors.primary
    }, 
    inativo: {
      color: theme.colors.error
    },
    btnStatus: {
      flex: 1, 
      backgroundColor: theme.colors.primary, 
      paddingHorizontal: theme.spacing.sm, 
      paddingVertical: theme.spacing.md,
      borderRadius: theme.spacing.md, 
      alignItems: "center",
      justifyContent: "center",
      minHeight: 48
    }, 
    buttonText: {
      color: theme.colors.surface,
      textAlign: "center", 
      fontWeight: "600"
    }, 
    buttonTextEditar: {
      color: theme.colors.textPrimary,
      textAlign: "center", 
      fontWeight: "600"
    }, 
    btnEditar: {
      flex: 1,
      backgroundColor: theme.colors.surface, 
      paddingHorizontal: theme.spacing.sm, 
      paddingVertical: theme.spacing.md,
      borderRadius: theme.spacing.md, 
      borderWidth: 1,
      borderColor: theme.colors.primaryDark,
      flexDirection: 'row', 
      alignItems: "center", 
      justifyContent: "center", 
      gap: theme.spacing.xs, 
      minHeight: 48
    }, 
    containerBtns: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.sm,
      marginTop: "auto"
    }, 
    menu: {
      marginBottom: theme.spacing.xs,
      padding: 4
    }, 
    statusContainer: {
      alignSelf: "flex-start", 
      paddingHorizontal: theme.spacing.sm, 
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.borderRadius.md, 
      marginBottom: theme.spacing.md
    }, 
    statusContainerAtivo: {
      backgroundColor: "#E3F5F1"
    }, 
    statusContainerInativo: {
      backgroundColor: "#FCE8EA"
    }, 
    containerHeader: {
      justifyContent: "center", 
      alignItems: "center",
      marginBottom: theme.spacing.md
    }, 
    titleHeader: {
      fontSize: 20, 
      color: theme.colors.textPrimary, 
      fontWeight: "600", 
      marginBottom: theme.spacing.sm
    }, 
    descriptionHeader: {
      fontSize: 14,
      color: theme.colors.textSecondary, 
      fontWeight: "600"
    }
  })