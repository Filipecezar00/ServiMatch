import { useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { profile_informations } from "../../api/profile";
import { useAuthStore } from "../../stores/useAuthStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
  Modal,
  TextInput,
  StyleSheet,
  Image,
  Platform
} from "react-native";
import { criarConversa } from "../../api/chat"
import { editar_foto } from "../../api/profile"
import { editar_profile } from "../../api/profile";
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker"; 
import { useGlobalAlert } from "../../components/GlobalAlert";

export function Profile() {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { showAlert } = useGlobalAlert();
  
  const usuarioId = useAuthStore((store) => store.usuario?.id);
  const logout = useAuthStore((store) => store.logout);
  const route = useRoute();
  const navigation = useNavigation();
  const [isLoadingChat, setIsLoadingChat] = useState(false);

  const params = route.params as { id?: number } | undefined;
  const perfilTargetId = params?.id || usuarioId;
  const ehMeuPerfil = !params?.id || Number(params.id) === Number(usuarioId);
  const queryClient = useQueryClient();
  const [imagem, setImagem] = useState<ImagePicker.ImagePickerAsset | null>(null); 

  const [isOpenModal, setOpenModal] = useState(false);

  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["Profile", perfilTargetId],
    queryFn: () => profile_informations(perfilTargetId),
    enabled: !!perfilTargetId,
  });

  const { mutate: mutateEditarFoto, isPending: isEnviandoFoto } = useMutation({
    mutationFn: editar_foto,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["Profile", perfilTargetId] }); 
      showAlert({ title: "Sucesso", message: "Foto atualizada com sucesso!", type: "success" }); 
    }, 
    onError: (error: any) => {
      showAlert({ title: "Atenção", message: error.message, type: "error" }); 
    }
  });

  async function selecionarImagem() {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1], 
      quality: 0.8
    }); 
    if (resultado.canceled) {
      return
    }
    const imagemSelecionada = resultado.assets[0]; 
    setImagem(imagemSelecionada); 
    mutateEditarFoto(imagemSelecionada);
  }

  const {
    mutate: mutateSalvar,
    isPending,
  } = useMutation({
    mutationFn: editar_profile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["Profile"] });
      setOpenModal(false);
      showAlert({ title: "Sucesso", message: "Perfil editado com sucesso!", type: "success" });
    },
    onError: (error: any) => {
      showAlert({ title: "Atenção", message: error.message, type: "error" });
    },
  });

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  
  const handleEditar = () => {
    if (profile?.usuario) {
      setNome(profile.usuario.nome);
      setEmail(profile.usuario.email || "");
    }
    setOpenModal(true);
  };

  const handleSalvar = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!nome || nome.trim().length < 3) {
      return showAlert({ title: "Atenção", message: "O nome deve conter no mínimo três caracteres", type: "error" });
    }
    if (!emailRegex.test(email.trim())) {
      return showAlert({ title: "Atenção", message: "O email não possui um formato válido", type: "error" });
    }
    mutateSalvar({ nome: nome.trim(), email: email.trim() });
  };

  const handleFecharModal = () => {
    setOpenModal(false);
  };

  const handleLogout = () => {
    showAlert({
      title: "Confirmar",
      message: "Deseja realmente deslogar?",
      buttons: [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Deslogar",
          style: "destructive",
          onPress: () => {
            queryClient.clear();
            logout();
          },
        },
      ]
    });
  };

  const handleCriarConversa = async () => {
    if (!profile?.usuario.id) {
      showAlert({ title: "Aviso", message: "Informações do prestador indisponíveis no momento", type: "error" });
      return
    }
    try {
      setIsLoadingChat(true);
      const data = await criarConversa({ receiver_id: Number(profile?.usuario.id) });
      const conversa_id = data?.id || data?.conversas?.id;
      if (conversa_id) {
        navigation.navigate("Chat", { conversa_id }); 
      } else {
        showAlert({ title: "Erro", message: "Não foi possível obter a sala da conversa", type: "error" }); 
      }
    } catch (error: any) {
      showAlert({ title: "Erro ao iniciar conversa", message: error?.response?.data?.message || error.message, type: "error" });
    } finally {
      setIsLoadingChat(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }} >
        <Text style={styles.tituloSecao}>Erro ao renderizar Perfil</Text>
        <Pressable onPress={() => refetch()} style={styles.botaoPadrao}>
          <Text style={styles.textBotaoPadrao}>Tente Novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable 
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.backButton,
            pressed && Platform.OS === 'web' && { opacity: 0.7 },
            Platform.OS === 'web' && { cursor: 'pointer' } as any
          ]}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Perfil</Text>
        <View style={{ width: 40 }} />
      </View>
      
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View>
          <View>
            <View style={styles.cartaoPerfil}>
              {profile?.usuario.image_url ? (
                <Image source={{ uri: profile.usuario.image_url }} style={styles.fotoPerfil} />
              ) : (
                <MaterialCommunityIcons name="account-circle" size={100} color={theme.colors.textSecondary} />
              )}
              
              <Pressable 
                onPress={selecionarImagem} 
                disabled={!ehMeuPerfil || isEnviandoFoto}
                style={Platform.OS === 'web' && { cursor: ehMeuPerfil ? 'pointer' : 'default' } as any}
              >
                {isEnviandoFoto && (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                )}
                {ehMeuPerfil && (
                  <MaterialCommunityIcons name="camera" size={18} color={theme.colors.primary} style={styles.iconeCamera} />    
                )}
              </Pressable>    
              
              <Text style={styles.nomeUsuario}>{profile?.usuario.nome}</Text>
              <View style={styles.descricaoUsuario}>
                {profile.usuario.total_reviews === 0 ? (
                  <Text style={styles.textSubtitle}>Novo na plataforma</Text>
                ) : (
                  <View style={styles.containerNotas}>
                    <Text style={styles.textSubtitle}>
                      Nota: {Number(profile.usuario.media_rating).toFixed(1)}{" "}
                    </Text>
                    <MaterialCommunityIcons name="star" size={18} color="#F4B400" />
                    {profile.usuario.total_reviews === 1 ? (
                      <Text style={styles.textSubtitle}>
                        {profile.usuario.total_reviews} Avaliação 
                      </Text>
                    ) : (
                      <Text style={styles.textSubtitle}>
                        {profile.usuario.total_reviews} Avaliações
                      </Text>
                    )} 
                  </View>
                )}
              </View>
              <Text style={styles.informacoesEstatisticas}>
                Trocas Concluidas: {profile?.usuario?.trocas_concluidas || 0}
              </Text>
            </View>

            <View style={{ marginBottom: theme.spacing.lg }}>
              <Text style={styles.tituloSecao}>Serviços Oferecidos</Text>
              {profile.usuario.servicos.length === 0 ? (
                <View>
                  <Text style={styles.tituloSecao}>
                    {ehMeuPerfil
                      ? "Você ainda não ofereceu nenhum serviço"
                      : "Este usuário ainda não cadastrou nenhum serviço"}
                  </Text>
                  {ehMeuPerfil && (
                    <Pressable
                      onPress={() => navigation.navigate("CriarServico")}
                      style={({ pressed }) => [
                        styles.botaoPadrao,
                        pressed && Platform.OS === 'web' && { opacity: 0.9 },
                        Platform.OS === 'web' && { cursor: 'pointer' } as any
                      ]}
                    >
                      <Text style={styles.textBotaoPadrao}> + Cadastrar meu primeiro serviço</Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                <View>
                  {profile?.usuario.servicos.map((servico) => {
                    return (
                      <View key={servico.id} style={styles.cartaoCard}>
                        <Text style={styles.tituloServico}>{servico.titulo}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        </View>

        <Text style={styles.tituloSecao}>Avaliações Recebidas</Text>
        {profile.reviews.length === 0 ? (
          <Text style={styles.informacoesMembro}>Nenhuma avaliação recebida até o momento</Text>
        ) : (
          profile.reviews.map((review) => (
              <View key={review.id} style={styles.cartaoCard}>
              <Text style={styles.nomeAvaliador}>{review.reviewer_nome}</Text>
              <Text style={styles.notaAvaliacao}>Nota: {review.rating}</Text>
              <Text style={styles.comentarioAvaliacao}>{review.comment}</Text>
            </View>
          ))
        )}

        <View>
          <Text style={styles.informacoesMembro}>
            Membro desde: {profile?.usuario.criado_em
              ? new Date(profile.usuario.criado_em).toLocaleDateString("pt-BR")
              : "-"}
          </Text>
        </View>
    
        {ehMeuPerfil ? (
          <View style={styles.containerbtns}>
            <Pressable 
              onPress={handleEditar} 
              style={({ pressed }) => [
                styles.btnEditar,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
            >
              <Text style={styles.btnTextEditar}>Editar Perfil</Text>
            </Pressable>
            <Pressable 
              onPress={handleLogout} 
              style={({ pressed }) => [
                styles.btnSair,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
            >
              <MaterialCommunityIcons name="logout" size={18} color={theme.colors.surface} />
              <Text style={styles.btnTextSair}>Sair da Conta</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.containerbtns}>
            <Pressable 
              onPress={handleCriarConversa} 
              disabled={isLoadingChat} 
              style={({ pressed }) => [
                styles.botaoPadrao,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
            >
              {isLoadingChat ? (
                <ActivityIndicator size="small" color={theme.colors.surface} />
              ) : (
                <Text style={styles.textBotaoPadrao}>Conversar com o prestador</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={isOpenModal}
        animationType="fade"
        transparent={true}
        onRequestClose={handleFecharModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalConteudo}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Editar Perfil</Text>
              <Pressable 
                onPress={handleFecharModal}
                style={({ pressed }) => [
                  { padding: 4 },
                  pressed && Platform.OS === 'web' && { opacity: 0.7 },
                  Platform.OS === 'web' && { cursor: 'pointer' } as any
                ]}
              >
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={styles.modalDescricao}>
              Altere seu nome e email abaixo.
            </Text>

            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>Nome Completo</Text>
              <TextInput
                onChangeText={setNome}
                value={nome}
                placeholder="Digite seu nome"
                placeholderTextColor={theme.colors.textSecondary}
                style={[styles.campoInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
              />
            </View>

            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>E-mail</Text>
              <TextInput
                onChangeText={setEmail}
                value={email}
                placeholder="Digite seu email"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="done"
                style={[styles.campoInput, Platform.OS === 'web' && { outlineStyle: 'none' } as any]}
              />
            </View>
            
            <View style={styles.modalAcoes}>
              <Pressable 
                onPress={handleFecharModal}
                style={({ pressed }) => [
                  styles.botaoCancelar,
                  pressed && Platform.OS === 'web' && { opacity: 0.8 },
                  Platform.OS === 'web' && { cursor: 'pointer' } as any
                ]}
              >
                <Text style={styles.textoBotaoCancelar}>Cancelar</Text>
              </Pressable>
              
              <Pressable 
                onPress={handleSalvar} 
                disabled={isPending} 
                style={({ pressed }) => [
                  styles.botaoPadrao,
                  pressed && Platform.OS === 'web' && { opacity: 0.9 },
                  Platform.OS === 'web' && { cursor: isPending ? 'default' : 'pointer' } as any
                ]}
              >
                {isPending ? (
                  <ActivityIndicator size="small" color={theme.colors.surface} />
                ) : (
                  <Text style={styles.textBotaoPadrao}>Salvar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  ); 
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background, 
    }, 
    conteudo: {
      padding: theme.spacing.md, 
      paddingBottom: theme.spacing.xl,
      width: "100%",
      maxWidth: Platform.OS === 'web' ? 600 : "100%",
      alignSelf: "center"
    }, 
    cartaoPerfil: {
      backgroundColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.lg, 
      padding: theme.spacing.md, 
      marginBottom: theme.spacing.lg,
      borderWidth: 1, 
      borderColor: theme.colors.border,
      alignItems: "center",
      minHeight: 220, 
    }, 
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
      paddingTop: Platform.OS === 'ios' ? 50 : theme.spacing.md,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: theme.colors.textPrimary,
    },
    backButton: {
      padding: 8,
      marginLeft: -8,
    },
    nomeUsuario: {
      fontSize: 24,
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
    }, 
    cartaoCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md, 
      padding: theme.spacing.md, 
      marginBottom: theme.spacing.md, 
      borderWidth: 1, 
      borderColor: theme.colors.border, 
    }, 
    tituloSecao: {
      fontSize: 20, 
      fontWeight: "600", 
      paddingLeft: theme.spacing.sm,
      color: theme.colors.textPrimary,
      marginBottom: theme.spacing.md
    },
    descricaoUsuario: {}, 
    containerNotas: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: theme.spacing.xs,
    },
    containerbtns: {
      flexDirection: "row",
      justifyContent: "center",
      gap: theme.spacing.md,
      marginTop: theme.spacing.lg,
      flexWrap: "wrap",
    }, 
    btnEditar: {
      minHeight: 50,
      alignItems: "center", 
      justifyContent: "center",
      backgroundColor: theme.colors.primary,
      borderWidth: 1,
      borderColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: theme.spacing.lg,
      flex: Platform.OS === "web" ? 1 : 0,
      maxWidth: Platform.OS === "web" ? 200 : undefined,
      paddingVertical: theme.spacing.md,
    }, 
    btnTextEditar: {
      color: theme.colors.surface,
      fontSize: 16,
      fontWeight: "600"
    },
    btnTextSair: {
      color: theme.colors.surface,
      fontSize: 16,
      fontWeight: "600"
    }, 
    btnSair: {
      flexDirection: "row",
      justifyContent: "center", 
      alignItems: "center",
      gap: theme.spacing.xs, 
      minHeight: 50,
      backgroundColor: theme.colors.error,
      borderWidth: 1,
      borderColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      flex: Platform.OS === "web" ? 1 : 0,
      maxWidth: Platform.OS === "web" ? 200 : undefined
    },
    informacoesMembro: {
      fontSize: 14, 
      color: theme.colors.textSecondary,
      fontWeight: "bold", 
      paddingLeft: theme.spacing.sm,
    },
    tituloServico: {
      fontSize: 16,
      fontWeight: "600", 
      color: theme.colors.textPrimary  
    }, 
    nomeAvaliador: {
      fontSize: 16, 
      fontWeight: "600",
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.xs
    }, 
    comentarioAvaliacao: {
      fontSize: 14, 
      lineHeight: 20, 
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs
    }, 
    notaAvaliacao: {
      fontSize: 14, 
      fontWeight: "bold", 
      color: theme.colors.textPrimary
    }, 
    informacoesEstatisticas: {
      fontSize: 14,
      color: theme.colors.textPrimary,
      marginTop: theme.spacing.sm,
    }, 
    
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.65)",
      justifyContent: "center",
      alignItems: "center",
      padding: theme.spacing.lg,
    },
    modalConteudo: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg, 
      padding: theme.spacing.lg, 
      borderWidth: 1,
      borderColor: theme.colors.border,
      maxWidth: Platform.OS === "web" ? 500 : "100%",
      width: "100%",
      ...(Platform.OS === 'web' && {
        boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.4)',
      } as any),
    }, 
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: theme.spacing.xs,
    },
    modalTitulo: {
      fontSize: 22, 
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
    }, 
    modalDescricao: {
      fontSize: 14, 
      color: theme.colors.textSecondary, 
      marginBottom: theme.spacing.lg, 
      lineHeight: 20
    },
    campoContainer: {
      marginBottom: theme.spacing.md
    }, 
    campoLabel: {
      fontSize: 16, 
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.xs
    }, 
    campoInput: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: theme.colors.border, 
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: theme.spacing.md, 
      backgroundColor: theme.colors.background,
      fontSize: 16,
      color: theme.colors.textPrimary,
    }, 
    modalAcoes: {
      flexDirection: "row", 
      justifyContent: "flex-end",
      gap: theme.spacing.md,
      marginTop: theme.spacing.md, 
    },
    botaoCancelar: {
      justifyContent: "center",
      alignItems: "center", 
      minHeight: 48,
      backgroundColor: theme.colors.surface, 
      borderWidth: 1,
      borderColor: theme.colors.primaryDark, 
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: theme.spacing.md, 
    }, 
    textoBotaoCancelar: {
      fontSize: 14,
      fontWeight: "600",
      color: theme.colors.textPrimary
    }, 
    botaoPadrao: {
      minHeight: 48,
      justifyContent: "center",
      alignItems: "center", 
      backgroundColor: theme.colors.primary,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.md, 
    }, 
    textBotaoPadrao: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.colors.surface
    }, 
    fotoPerfil: {
      width: 100, 
      height: 100,
      borderRadius: 50,
    }, 
    textSubtitle: {
      color: theme.colors.textPrimary
    },
    iconeCamera: {}
  })