import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  editarServicoWanted,
  obterServicoWantedId,
  listarCategorias,
} from "../../api/serviceWanted";
import { useState, useEffect } from "react";
import { RouteProp, useNavigation } from "@react-navigation/native";
import { useRoute } from "@react-navigation/native";
import { ServiceStackWantedParamList } from "../../navigation/ServicesStack";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform
} from "react-native";
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useGlobalAlert } from "../../components/GlobalAlert";

export function EditarServicoWanted() {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { showAlert } = useGlobalAlert();
  
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [erroLocal, setErroLocal] = useState("");

  type EditarServicoWantedRouter = RouteProp<
    ServiceStackWantedParamList,
    "EditarServicoProcurado"
  >;
  const route = useRoute<EditarServicoWantedRouter>();
  const { id } = route.params;
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const [campoAtivo, setCampoAtivo] = useState<"titulo" | "descricao" | null>(null);

  const {
    data: categorias,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["listarCategorias"],
    queryFn: listarCategorias,
    staleTime: 1000 * 60 * 5,
  });

  const { data: servico } = useQuery({
    queryKey: ["servicoWanted", id],
    queryFn: () => obterServicoWantedId(id),
    enabled: !!id,
  });

  const { mutate, isPending } = useMutation({
    mutationKey: ["editarServicoWanted"],
    mutationFn: editarServicoWanted,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listarServicosProcurados"] });
      showAlert({ title: "Sucesso", message: "Serviço editado com sucesso!", type: "success" });
      navigation.goBack();
    },
    onError: (erro: Error) => {
      showAlert({ title: "Erro ao editar", message: erro.message, type: "error" });
    },
  });

  const handleSubmit = () => {
    setErroLocal("");
    if (!titulo || titulo.trim().length < 5) {
      return setErroLocal("O campo de titulo deve possuir no mínimo cinco caracteres");
    }
    if (!descricao || descricao.trim().length < 10) {
      return setErroLocal("O campo de descrição deve possuir no mínimo dez caracteres");
    }
    if (!categoryId) {
      return setErroLocal("Preencha uma categoria antes de criar o serviço");
    }

    mutate({ id, titulo, descricao, categoryId: categoryId });
  };

  useEffect(() => {
    if (servico) {
      setTitulo(servico.titulo);
      setDescricao(servico.descricao);
      setCategoryId(servico.categoryId);
    }
  }, [servico]);

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : (Platform.OS === "android" ? "height" : undefined)} 
      style={styles.containerKeyboard}
    >
      <View style={styles.container}>
        <View style={{ flex: 1, width: '100%', maxWidth: 800, alignSelf: 'center' }}>
          
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.containerVoltar}>
              <Pressable 
                onPress={() => navigation.goBack()} 
                style={({ pressed }) => [
                  styles.botaoVoltar,
                  pressed && Platform.OS === 'web' && { opacity: 0.7 },
                  Platform.OS === 'web' && { cursor: 'pointer' } as any
                ]}
              >
                <MaterialCommunityIcons name="arrow-left" size={18} color={theme.colors.textPrimary} />
                <Text style={styles.textVoltar}>Voltar</Text>
              </Pressable>
            </View>

            <View style={styles.header}>
              <Text style={styles.titleHeader}>Edite o serviço procurado</Text>
              <Text style={styles.descriptionHeader}>Preencha os campos abaixo</Text>
            </View>

            {erroLocal && (
              <View style={styles.errorBox}>
                <Text style={styles.textError}>Erro ao Editar serviço: {erroLocal}</Text>
              </View>
            )}

            <Text style={styles.titulo}>Editar Titulo</Text>
            <TextInput
              placeholder="Digite o titulo"
              value={titulo}
              onChangeText={setTitulo}
              onFocus={() => setCampoAtivo("titulo")}
              onBlur={() => setCampoAtivo(null)}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="sentences"
              maxLength={200}
              style={[
                styles.input, 
                campoAtivo === "titulo" && styles.inputAtivo,
                Platform.OS === 'web' && { outlineStyle: 'none' } as any
              ]}
            />

            <Text style={styles.titulo}>Editar a Descrição</Text>
            <TextInput
              placeholder="Digite a Descrição"
              value={descricao}
              onChangeText={setDescricao}
              maxLength={1000}
              multiline
              onFocus={() => setCampoAtivo("descricao")}
              placeholderTextColor={theme.colors.textSecondary}
              onBlur={() => setCampoAtivo(null)}
              textAlignVertical="top"
              autoCapitalize="sentences"
              style={[
                styles.inputDescricao, 
                campoAtivo === "descricao" && styles.inputAtivo,
                Platform.OS === 'web' && { outlineStyle: 'none' } as any
              ]}
            />

            <Text style={styles.titulo}>Editar Categoria</Text>
            {isLoading ? (
              <ActivityIndicator size={'small'} color={theme.colors.primaryDark} />
            ) : (
              categorias?.map((categoria) => {
                const isSelected = categoria.id === categoryId;
                return (
                  <View key={categoria.id}>
                    <Pressable 
                      onPress={() => setCategoryId(categoria.id)} 
                      style={({ pressed }) => [
                        styles.btnCategoria,
                        pressed && { opacity: 0.7 },
                        isSelected && styles.categoriaSelecionada,
                        pressed && Platform.OS === 'web' && { borderColor: theme.colors.primary },
                        Platform.OS === 'web' && { cursor: 'pointer' } as any
                      ]}
                    >
                      <Text style={styles.categoriaNome}>{categoria.nome}</Text>
                    </Pressable>
                  </View>
                );
              })
            )}

            <Pressable 
              onPress={handleSubmit} 
              disabled={isPending} 
              style={({ pressed }) => [
                styles.btnConfirmar,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: isPending ? 'default' : 'pointer' } as any
              ]}
            >
              {isPending ? (
                <ActivityIndicator size={"small"} color={theme.colors.primaryDark} />
              ) : (
                <Text style={styles.textBtnConfirmar}>Confirmar</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    containerKeyboard: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    container: {
      flex: 1, 
      padding: theme.spacing.lg, 
    }, 
    containerVoltar: {
      flexDirection: "row", 
      paddingBottom: theme.spacing.md
    }, 
    botaoVoltar: {
      flexDirection: 'row', 
      alignItems: "center", 
      gap: theme.spacing.xs
    }, 
    textVoltar: {
      paddingVertical: theme.spacing.xs,
      color: theme.colors.textPrimary
    }, 
    header: {
      alignItems: "center", 
      justifyContent: "center", 
      marginBottom: theme.spacing.md
    }, 
    titleHeader: {
      fontSize: 20, 
      fontWeight: "700", 
      color: theme.colors.primaryDark, 
      marginBottom: theme.spacing.xs
    }, 
    descriptionHeader: {
      fontSize: 16, 
      fontWeight: "400", 
      color: theme.colors.textSecondary
    }, 
    titulo: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.colors.textPrimary,
      marginBottom: theme.spacing.xs
    }, 
    input: {
      marginBottom: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      minHeight: 48,
      borderColor: theme.colors.border,
      color: theme.colors.textPrimary, 
    }, 
    inputAtivo: {
      borderColor: theme.colors.primaryDark
    },
    inputDescricao: {
      marginBottom: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      minHeight: 150,
      color: theme.colors.textPrimary, 
    },
    btnCategoria: {
      marginBottom: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border
    }, 
    categoriaSelecionada: {
      borderColor: theme.colors.primaryDark,
      backgroundColor: theme.colors.background,
    }, 
    categoriaNome: {
      fontSize: 14,
      fontWeight: "400",
      color: theme.colors.textPrimary,
    }, 
    btnConfirmar: {
      marginTop: theme.spacing.md,
      backgroundColor: theme.colors.primary,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 48
    }, 
    textBtnConfirmar: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.colors.surface  
    }, 
    errorBox: {
      backgroundColor: "#FDE8E8",
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      marginBottom: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.error
    },
    textError: {
      color: theme.colors.error,
      fontSize: 14,
      fontWeight: "500"
    }
  })