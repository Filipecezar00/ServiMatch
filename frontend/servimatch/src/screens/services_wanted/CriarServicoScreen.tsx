import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { criarServicoWanted, listarCategorias } from "../../api/serviceWanted";
import { useState } from "react";
import {
  Pressable,
  View,
  Text,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  ScrollView, 
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { useNavigation } from "@react-navigation/native";
import { useGlobalAlert } from "../../components/GlobalAlert";

export function CriarServicoWanted() {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { showAlert } = useGlobalAlert();
  
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [erroLocal, setErroLocal] = useState("");

  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const {
    data: categorias,
    isLoading,
  } = useQuery({
    queryKey: ["listarCategorias"],
    queryFn: listarCategorias,
    staleTime: 1000 * 60 * 5,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: criarServicoWanted,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listarServicosProcurados"] });
      showAlert({ title: "Sucesso", message: "Serviço procurado criado com sucesso!", type: "success" });
      navigation.goBack();
    },
    onError: (erro: Error) => {
      showAlert({ title: "Erro ao criar", message: erro.message, type: "error" });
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
      return setErroLocal("Preencha uma categoria antes de criar o Serviço");
    }

    mutate({ titulo, descricao, categoryId: categoryId });
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : (Platform.OS === "android" ? "height" : undefined)}
    >
      <View style={styles.conteudoPrincipal}>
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
          <Text style={styles.titleHeader}>Criar Serviço</Text>
          <Text style={styles.descriptionHeader}>Descreva o serviço que você procura</Text>
        </View>

        <ScrollView 
          contentContainerStyle={styles.containerEdicao} 
          keyboardShouldPersistTaps="handled" 
          showsVerticalScrollIndicator={false} 
          style={styles.scrollFormulario}
        >
          {erroLocal.length > 0 && (
            <View style={styles.errorBox}>
              <Text style={styles.textError}>{erroLocal}</Text>
            </View>
          )}

          <Text style={styles.titulo}>Titulo do Serviço</Text>
          <TextInput
            placeholder="Digite o titulo"
            placeholderTextColor={theme.colors.textSecondary}
            value={titulo}
            onChangeText={setTitulo}
            autoCapitalize="sentences"
            maxLength={200}
            style={[styles.input, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
          />

          <Text style={styles.titulo}>Descrição do Serviço</Text>
          <TextInput
            placeholder="Digite a Descrição"
            placeholderTextColor={theme.colors.textSecondary}
            value={descricao}
            onChangeText={setDescricao}
            multiline
            textAlignVertical="top"
            autoCapitalize="sentences"
            style={[styles.inputDescricao, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
            maxLength={1000}
          />

          <Text style={styles.titulo}>Categorias Disponíveis</Text>
          <View style={styles.containerCategorias}>
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              categorias?.map((categoria) => {
                const isSelected = categoria.id === categoryId;
                return (
                  <View key={categoria.id}>
                    <Pressable 
                      onPress={() => setCategoryId(categoria.id)} 
                      style={({ pressed}) => [
                        styles.categoriaButton,
                        pressed && { opacity: 0.7 },
                        isSelected && styles.categoriaSelecionada,
                        pressed && Platform.OS === 'web' && { borderColor: theme.colors.primary },
                        Platform.OS === 'web' && { cursor: 'pointer' } as any
                      ]}
                    >
                      <Text style={[styles.categoriaNome, isSelected && { fontWeight: '600' }]}>{categoria.nome}</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
          
          <Pressable 
            onPress={handleSubmit} 
            disabled={isPending} 
            style={({ pressed }) => [
              styles.buttonCadastrar,
              pressed && Platform.OS === 'web' && { opacity: 0.9 },
              Platform.OS === 'web' && { cursor: isPending ? 'default' : 'pointer' } as any
            ]}
          >
            {isPending ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Text style={styles.cadastrarText}>Cadastrar Serviço</Text>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: { 
      flex: 1,
      backgroundColor: theme.colors.background,
      padding: theme.spacing.lg,
    }, 
    conteudoPrincipal: {
      flex: 1,
      width: '100%',
      maxWidth: 800,
      alignSelf: 'center',
    },
    scrollFormulario: {
      flex: 1
    },
    containerVoltar: {
      flexDirection: "row",
      paddingBottom: theme.spacing.md,
    }, 
    botaoVoltar: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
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
      color: theme.colors.textSecondary,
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
    }, 
    containerEdicao: {
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xl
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
      color: theme.colors.textPrimary 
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
      color: theme.colors.textPrimary
    }, 
    containerCategorias: {}, 
    categoriaNome: {
      fontSize: 14,
      fontWeight: "400",
      color: theme.colors.textPrimary,
    }, 
    categoriaButton: {
      marginBottom: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border
    }, 
    categoriaSelecionada: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.background,
    }, 
    buttonCadastrar: {
      marginTop: theme.spacing.md,
      backgroundColor: theme.colors.primary,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.sm,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 48
    }, 
    cadastrarText: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.colors.surface  
    }
  })