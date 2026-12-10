import { useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  View,
  ActivityIndicator,
  Pressable,
  Text,
  Modal,
  ScrollView,
  FlatList,
  TextInput,
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform,
  Image,
  useWindowDimensions
} from "react-native";
import { useAppTheme } from "../../styles/theme/useAppTheme";
import { obterServicoWantedId, listarServicosWantedPorUsuario } from "../../api/serviceWanted";
import { obterDetalhesServicoPorId } from "../../api/serviceOffered";
import { listaMeusServicos } from "../../api/serviceOffered";
import { criarProposta } from "../../api/exchangeProposals";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppStackParamList } from "../../types/types";
import { criarConversa } from "../../api/chat"; 
import { useAuthStore } from "../../stores/useAuthStore";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { profile_informations } from "../../api/profile";
import { useGlobalAlert } from "../../components/GlobalAlert";

export function DetalhesServico() {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { showAlert } = useGlobalAlert();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;
  
  const route = useRoute();
  type NavigationProps = NativeStackNavigationProp<AppStackParamList>;
  const navigation = useNavigation<NavigationProps>();
  const [modalVisual, setModalVisual] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const params = route.params as { id: number; tipo: "offered" | "wanted"; };
  const [servicoSelecionadoId, setServicoSelecionadoId] = useState<number | null>(null);
  const [servicoWantedSelecionadoId, setServicoWantedSelecionadoId] = useState<number | null>(null); 
  const [loadingChat, setLoadingChat] = useState(false);
  const { id, tipo } = params; 
  const usuarioId = useAuthStore((state) => state.usuario?.id);
  const [imagemAtual, setImagemAtual] = useState(0); 

  const {
    data: detalhes,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["detalhesServicos", id, tipo],
    queryFn: () => tipo === "wanted" ? obterServicoWantedId(id) : obterDetalhesServicoPorId(id),
    enabled: !!id && !!tipo,
  });

  const perfilTargetId = detalhes?.user_id;

  const { data: servicos, isLoading: LoadingServices } = useQuery({
    queryKey: ["meusServicos"],
    queryFn: listaMeusServicos,
    enabled: modalVisual,
  });

  const {
    data: servicoWantedUsuario,
    isLoading: loadingWantedUsuario,
  } = useQuery({
    queryKey: ["servicosWantedUsuario", detalhes?.user_id],
    queryFn: () => listarServicosWantedPorUsuario(detalhes!.user_id),
    enabled: modalVisual && tipo === "offered" && !!detalhes?.user_id,
  });

  const {
    mutate,
    isPending,
    error: erroMutation,
  } = useMutation({
    mutationFn: criarProposta,
    onSuccess: () => {
      showAlert({ title: "Sucesso", message: "Proposta enviada com sucesso!", type: "success" });
      setModalVisual(false);
      setMensagem("");
      setServicoSelecionadoId(null);
      setServicoWantedSelecionadoId(null); 
    },
    onError: (error: any) => {
      showAlert({ title: "Erro ao enviar Proposta", message: error?.message || "Ocorreu um erro inesperado.", type: "error" });
    },
  });

  const { data: profile } = useQuery({
    queryKey: ["Profile", perfilTargetId], 
    queryFn: () => profile_informations(perfilTargetId), 
    enabled: !!perfilTargetId
  }); 

  const handleSubmit = (
    offered_service_id: number | null,
    mensagem: string,
  ) => {
    const receiver_id = detalhes?.user_id;
    const wanted_service_id = tipo === "wanted" ? id : servicoWantedSelecionadoId;

    if (!receiver_id) {
      showAlert({ title: "Atenção", message: "Usuário sem permissão.", type: "error" });
      return;
    }

    if (tipo === "wanted" && !wanted_service_id) {
      showAlert({ title: "Atenção", message: "Informe o serviço desejado.", type: "error" });
      return;
    }

    if (!offered_service_id) {
      showAlert({ title: "Atenção", message: "Informe o serviço oferecido.", type: "error" });
      return;
    }

    if (!mensagem || !mensagem.trim()) {
      showAlert({ title: "Atenção", message: "Escreva os detalhes da proposta.", type: "error" });
      return;
    }

    mutate({ receiver_id, wanted_service_id, offered_service_id, mensagem });
  };

  const handleCriarConversa = async () => {
    if (!detalhes?.user_id || !id) {
      showAlert({ title: "Aviso", message: "Informações do prestador indisponíveis no momento.", type: "error" }); 
      return
    }
    try {
      setLoadingChat(true);
      const data = await criarConversa({ receiver_id: detalhes.user_id, ...(tipo === "offered" ? { service_id: id } : {}) }); 
      const conversa_id = data?.id || data?.conversas?.id;

      if (conversa_id) {
        navigation.navigate("Chat", { conversa_id }); 
      } else {
        showAlert({ title: "Erro", message: "Não foi possível obter a sala da conversa.", type: "error" }); 
      }
    } catch (error: any) {
      showAlert({ title: "Erro ao iniciar conversa", message: error?.response?.data?.message || error.message, type: "error" }); 
    } finally {
      setLoadingChat(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.estadoCentralizado}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    )
  }

  if (isError || !detalhes) {
    return (
      <View style={styles.errorBox}>
        <Text style={styles.textError}>Erro ao consultar detalhes do serviço: {error?.message}</Text>
        <Pressable onPress={() => refetch()} style={styles.btnTentarNovamente}>
          <Text>Tente novamente</Text>
        </Pressable>
      </View>
    );
  }

  const imagensOrdenadas = [...(detalhes.imagens ?? [])].sort((a, b) => a.ordem - b.ordem);

  return (
    <View style={styles.webWrapper}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
          <View style={styles.cabecalho}>
            <Pressable 
              onPress={() => navigation.goBack()}
              accessibilityLabel="Voltar"  
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.botaoVoltar,
                pressed && Platform.OS === 'web' && { opacity: 0.7 },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
            </Pressable>
            <Text style={styles.tituloCabecalho}>Detalhes do Serviço</Text>     
          </View>

          <View style={styles.detalhesServicos}>
            <View style={styles.etiquetaCategoria}>
              <Text style={styles.categoriaServico}>{detalhes.categoria}</Text>
            </View>
            <Text style={styles.tituloServico}>{detalhes.titulo}</Text>
            <Text style={styles.descricaoServico}>{detalhes.descricao}</Text>

            <FlatList
              data={imagensOrdenadas}
              keyExtractor={(item) => String(item.ordem)}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.md }}
              snapToInterval={isDesktop ? 420 + theme.spacing.md : 280 + theme.spacing.md}
              decelerationRate="fast"
              onMomentumScrollEnd={(event) => {
                const deslocamento = event.nativeEvent.contentOffset.x; 
                const itemWidth = isDesktop ? 420 : 280;
                const indice = Math.round(deslocamento / (itemWidth + theme.spacing.md)); 
                setImagemAtual(indice);
              }}
              renderItem={({ item }) => (
                <View>
                  <Image 
                    source={{ uri: item.imageUrl }}
                    style={styles.imagemServico}
                    resizeMode="cover"
                  />
                </View>           
              )}
            />
            {imagensOrdenadas.length > 1 && (
              <View style={styles.containerOrdemImagens}>
                {imagensOrdenadas.map((imagem, index) => (
                  <View 
                    key={imagem.ordem} 
                    style={{
                      width: 8, 
                      height: 8, 
                      borderRadius: 4, 
                      backgroundColor: imagemAtual === index ? theme.colors.primary : theme.colors.border
                    }} 
                  />
                ))}
              </View>
            )}
          </View>
          
          <View>
            <Pressable
              style={({ pressed }) => [
                styles.detalhesPerfil, 
                pressed && styles.perfilPressionado, 
                pressed && Platform.OS === 'web' && { borderColor: theme.colors.primary },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
              onPress={() => {
                if (detalhes?.user_id) {
                  navigation.navigate("ProfileStack", {
                    screen: "Profile", 
                    params: { id: detalhes?.user_id }
                  });
                }
              }}
              accessibilityLabel={`Ver perfil do prestador`}
              accessibilityRole="button"
            >
              <View style={styles.iconePrestador}>
                {profile?.usuario.image_url ? (
                  <Image source={{ uri: profile.usuario.image_url }} style={styles.fotoPerfil} />     
                ) : (
                  <MaterialCommunityIcons name="account-outline" size={26} color={theme.colors.primaryDark} />
                )}
              </View>
              <View style={styles.informacoesPrestador}>
                <Text style={styles.rotuloPrestador}>
                  {tipo === "offered" ? "Prestador" : "Interessado"}
                </Text>
                <Text style={styles.nomePrestador}>{detalhes.prestador_nome}</Text>
                <Text style={styles.textoPerfil}>Ver Perfil</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.textSecondary} />
            </Pressable>
          </View>
        </ScrollView>

        {Number(usuarioId) !== Number(detalhes?.user_id) ? (
          <View style={styles.acoesPrestador}>
            <Pressable 
              onPress={() => setModalVisual(true)} 
              style={({ pressed }) => [
                styles.btnProporTroca,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: 'pointer' } as any
              ]}
            >
              <Text style={styles.textTroca}>Propor troca</Text>
            </Pressable>

            <Pressable 
              onPress={handleCriarConversa} 
              disabled={loadingChat} 
              style={({ pressed }) => [
                styles.btnConversar,
                pressed && Platform.OS === 'web' && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: loadingChat ? 'default' : 'pointer' } as any
              ]}
            >
              {loadingChat ? (
                <ActivityIndicator size="small" color={theme.colors.surface} />
              ) : (
                <Text style={styles.textConversar}>{tipo === "offered" ? "Conversar com o prestador" : "Conversar com quem procura o serviço"}</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.containerServico}>
            <Text style={styles.textSeuServico}>Esse é seu serviço!</Text>
          </View>
        )}

        <Modal
          visible={modalVisual}
          onRequestClose={() => setModalVisual(false)}
          transparent
          animationType="fade"
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : (Platform.OS === "android" ? "height" : undefined)} 
            style={styles.modalContainerWrapper}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContainer}>
                <View style={styles.cabecalhoModal}>
                  <View style={styles.textosCabecalhoModal}>
                    <Text style={styles.tituloModal}>Propor uma Troca</Text>
                    <Text style={styles.descricaoModal}>Escolha um serviço para oferecer e envie uma proposta</Text>
                  </View>
                  <Pressable 
                    onPress={() => setModalVisual(false)} 
                    accessibilityRole="button"
                    accessibilityLabel="Fechar Modal"
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.botaoFecharModal,
                      pressed && Platform.OS === 'web' && { opacity: 0.7 },
                      Platform.OS === 'web' && { cursor: 'pointer' } as any
                    ]}
                  >
                    <MaterialCommunityIcons name="close" size={24} color={theme.colors.textPrimary} />
                  </Pressable>
                </View>
                
                <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>
                  <Text style={styles.rotuloServicos}>Seus Serviços:</Text>
                  {LoadingServices ? (
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  ) : (
                    <FlatList
                      data={servicos ?? []}
                      keyExtractor={(item) => String(item.id)}
                      keyboardShouldPersistTaps="handled"
                      scrollEnabled={false}
                      renderItem={({ item }) => (
                        <Pressable
                          onPress={() => setServicoSelecionadoId(item?.id)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: servicoSelecionadoId === item.id }}
                          style={({ pressed }) => [
                            styles.cartaoServico, 
                            servicoSelecionadoId === item.id && styles.categoriaServicoSelecionado,
                            pressed && Platform.OS === 'web' && { borderColor: theme.colors.primary },
                            Platform.OS === 'web' && { cursor: 'pointer' } as any
                          ]}
                        >
                          <Text style={styles.tituloServicoModal}>{item.titulo}</Text>
                          <Text style={styles.descricaoServicoModal}>{item.descricao}</Text>
                        </Pressable>
                      )}
                      ListEmptyComponent={<Text style={styles.textoListaVazia}>Você ainda não possui serviços para oferecer</Text>}
                    />
                  )}

                  {tipo === "offered" && (
                    <View style={{ marginTop: theme.spacing.md }}>
                      <Text style={styles.rotuloServicos}>Serviços desejados pelo prestador (opcional):</Text>
                      {loadingWantedUsuario ? (
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                      ) : (
                        <FlatList
                          data={servicoWantedUsuario ?? []}
                          keyExtractor={(item) => String(item.id)}
                          keyboardShouldPersistTaps="handled"
                          scrollEnabled={false}
                          renderItem={({ item }) => (
                            <Pressable
                              onPress={() => setServicoWantedSelecionadoId(item.id)}
                              accessibilityRole="button"
                              accessibilityState={{ selected: servicoWantedSelecionadoId === item.id }}
                              style={({ pressed }) => [
                                styles.cartaoServico, 
                                servicoWantedSelecionadoId === item.id && styles.categoriaServicoSelecionado,
                                 pressed && Platform.OS === 'web' && { borderColor: theme.colors.primary },
                                Platform.OS === 'web' && { cursor: 'pointer' } as any
                              ]}
                            >
                              <Text style={styles.tituloServicoModal}>{item.titulo}</Text>
                              <Text style={styles.descricaoServicoModal}>{item.descricao}</Text>
                            </Pressable>
                          )}
                          ListEmptyComponent={<Text style={styles.textoListaVazia}>Esse prestador ainda não possui serviços desejados.</Text>}
                        />
                      )}
                    </View>
                  )}

                  <TextInput
                    value={mensagem}
                    placeholder="Explique os detalhes da sua proposta"
                    placeholderTextColor={theme.colors.textSecondary}
                    onChangeText={setMensagem}
                    textAlignVertical="top"
                    maxLength={500}
                    style={[styles.inputMensagem, Platform.OS === 'web' && { outlineStyle: 'none', textAlign: 'left' } as any]}
                  />
                </ScrollView>

                <Pressable
                  onPress={() => handleSubmit(servicoSelecionadoId, mensagem)}
                  disabled={isPending}
                  style={({ pressed }) => [
                    styles.botaoEnviarProposta,
                    pressed && Platform.OS === 'web' && { opacity: 0.9 },
                    Platform.OS === 'web' && { cursor: isPending ? 'default' : 'pointer' } as any
                  ]}
                >
                  {isPending ? (
                    <ActivityIndicator size="small" color={theme.colors.surface} />
                  ) : (
                    <Text style={styles.textoBotaoEnviar}>Enviar Proposta</Text>
                  )}
                </Pressable>
                
                <Pressable 
                  onPress={() => setModalVisual(false)} 
                  style={({ pressed }) => [
                    styles.botaoCancelar,
                    pressed && Platform.OS === 'web' && { opacity: 0.7 },
                    Platform.OS === 'web' && { cursor: 'pointer' } as any
                  ]}
                >
                  <Text style={styles.textoBotaoCancelar}>Cancelar</Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      width: '100%',
      maxWidth: 900,
    },
    conteudo: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md, 
      paddingBottom: theme.spacing.lg,
    }, 
    cabecalho: {
      flexDirection: "row", 
      alignItems: "center",
      marginBottom: theme.spacing.xl
    }, 
    detalhesServicos: {
      backgroundColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border, 
      padding: theme.spacing.lg,
      marginBottom: theme.spacing.lg
    }, 
    webWrapper: {
      flex: 1,
      backgroundColor: theme.colors.background,
      alignItems: 'center'
    },
    detalhesPerfil: {
      flexDirection: "row", 
      alignItems: "center",
      backgroundColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.lg, 
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.lg
    }, 
    acoesPrestador: {
      backgroundColor: theme.colors.surface, 
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
      width: '100%',
      maxWidth: 900
    }, 
    etiquetaCategoria: {
      alignSelf: 'flex-start',
      backgroundColor: "#E5F4F6",
      paddingHorizontal: theme.spacing.md, 
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.borderRadius.sm, 
      marginBottom: theme.spacing.md
    }, 
    textTroca: {
      color: theme.colors.surface, 
      fontSize: 16,
      fontWeight: "600"
    }, 
    textConversar: {
      color: theme.colors.surface, 
      fontSize: 16, 
      fontWeight: "600"
    }, 
    containerServico: {
      backgroundColor: theme.colors.surface, 
      borderWidth: 1, 
      borderColor: theme.colors.border, 
      borderRadius: theme.borderRadius.md, 
      padding: theme.spacing.lg, 
      margin: theme.spacing.lg
    }, 
    textSeuServico: {
      color: theme.colors.textPrimary, 
      fontSize: 15,
      fontWeight: "600",
      textAlign: "center",
    },
    btnProporTroca: {
      minHeight: 50, 
      alignItems: "center", 
      justifyContent: "center", 
      backgroundColor: theme.colors.primary, 
      borderRadius: theme.borderRadius.md, 
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md
    }, 
    btnConversar: {
      minHeight: 50, 
      alignItems: "center", 
      justifyContent: "center",
      backgroundColor: theme.colors.primary, 
      borderWidth: 1,
      borderColor: theme.colors.surface, 
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: theme.spacing.lg, 
      paddingVertical: theme.spacing.md
    }, 
    tituloServico: {
      fontSize: 26,
      fontWeight: "700", 
      lineHeight: 34, 
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.md
    },
    categoriaServico: {
      fontSize: 13,
      fontWeight: "600", 
      color: theme.colors.primaryDark
    }, 
    descricaoServico: {
      fontSize: 16, 
      lineHeight: 24,
      color: theme.colors.textSecondary
    }, 
    tituloCabecalho: {
      fontSize: 20,
      fontWeight: "700", 
      color: theme.colors.textPrimary,
      flexShrink: 1,
    },
    botaoVoltar: {
      width: 44,
      height: 44,
      alignItems: "center", 
      justifyContent: "center", 
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.surface,
      borderWidth: 1, 
      borderColor: theme.colors.border, 
      marginRight: theme.spacing.md
    },
    perfilPressionado: {
      opacity: 0.75
    }, 
    iconePrestador: {
      width: 48, 
      height: 48, 
      borderRadius: 24, 
      backgroundColor: "#E5F4F6", 
      alignItems: "center", 
      justifyContent: "center", 
      marginRight: theme.spacing.md
    }, 
    informacoesPrestador: {
      flex: 1, 
      minWidth: 0,
    }, 
    rotuloPrestador: {
      fontSize: 12,
      fontWeight: "600", 
      color: theme.colors.textSecondary, 
      marginBottom: theme.spacing.xs
    }, 
    nomePrestador: {
      fontSize: 16,
      fontWeight: "700", 
      color: theme.colors.textPrimary
    }, 
    textoPerfil: {
      fontSize: 13,
      color: theme.colors.primaryDark, 
      marginTop: theme.spacing.xs,
    }, 
    errorBox: {
      backgroundColor: "#FDE8E8", 
      borderWidth: 1, 
      borderColor: theme.colors.error, 
      borderRadius: theme.borderRadius.md, 
      padding: theme.spacing.md,
      marginBottom: theme.spacing.md
    }, 
    textError: {
      color: theme.colors.error, 
      fontSize: 14, 
      lineHeight: 20,
      textAlign: "center"
    }, 
    btnTentarNovamente: {
      backgroundColor: theme.colors.primary, 
      minHeight: 52, 
      paddingHorizontal: theme.spacing.md, 
      paddingVertical: theme.spacing.md, 
      borderRadius: theme.spacing.md, 
      alignItems: 'center', 
      justifyContent: "center", 
      marginTop: theme.spacing.sm
    }, 
    estadoCentralizado: {
      flex: 1, 
      alignItems: "center", 
      justifyContent: "center", 
      backgroundColor: theme.colors.background, 
      padding: theme.spacing.lg
    }, 
    modalOverlay: {
      flex: 1,
      justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end', 
      alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
      backgroundColor: "rgba(0,0,0,0.65)"
    }, 
    modalContainer: {
      width: Platform.OS === 'web' ? 550 : '100%',
      height: Platform.OS === 'web' ? 'auto' : '85%',
      backgroundColor: theme.colors.surface, 
      borderTopLeftRadius: theme.borderRadius.lg,
      borderTopRightRadius: theme.borderRadius.lg,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.lg, 
      maxHeight: "90%"
    },
    botaoFecharModal: {
      width: 40,
      height: 40, 
      alignItems: "center", 
      justifyContent: "center", 
      borderRadius: theme.borderRadius.md, 
      backgroundColor: theme.colors.background
    }, 
    cabecalhoModal: {
      flexDirection: "row", 
      alignItems: "flex-start", 
      justifyContent: "space-between", 
      marginBottom: theme.spacing.lg
    }, 
    tituloModal: {
      fontSize: 22,
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.xs
    }, 
    descricaoModal: {
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.textSecondary
    }, 
    textosCabecalhoModal: {
      flex: 1,
      marginRight: theme.spacing.md
    }, 
    rotuloServicos: {
      fontSize: 14,
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.sm
    }, 
    cartaoServico: {
      padding: theme.spacing.md, 
      marginBottom: theme.spacing.sm,
      borderWidth: 1, 
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.surface, 
    }, 
    tituloServicoModal: {
      fontSize: 15,
      fontWeight: "700", 
      color: theme.colors.textPrimary, 
      marginBottom: theme.spacing.xs
    }, 
    descricaoServicoModal: {
      fontSize: 13,
      lineHeight: 19,
      color: theme.colors.textSecondary
    }, 
    categoriaServicoSelecionado: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.background,
    },
    textoListaVazia: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      textAlign: 'center', 
      paddingVertical: theme.spacing.lg
    },
    inputMensagem: {
      minHeight: 90,
      maxHeight: 120,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md, 
      fontSize: 15, 
      color: theme.colors.textPrimary,
      backgroundColor: theme.colors.surface,
      marginTop: theme.spacing.md,
      marginBottom: theme.spacing.md,
      textAlignVertical: 'top',
      textAlign: "left"
    }, 
    botaoEnviarProposta: {
      minHeight: 50, 
      alignItems: "center",
      justifyContent: "center", 
      backgroundColor: theme.colors.primary, 
      borderRadius: theme.borderRadius.md, 
      padding: theme.spacing.md
    },
    textoBotaoEnviar: {
      fontSize: 16,
      fontWeight: "700", 
      color: theme.colors.surface
    }, 
    botaoCancelar: {
      alignItems: "center", 
      justifyContent: "center",
      minHeight: 44, 
      marginTop: theme.spacing.xs
    }, 
    textoBotaoCancelar: {
      fontSize: 15,
      fontWeight: "600", 
      color: theme.colors.textSecondary,
    }, 
    imagemServico: {
      width: Platform.OS === 'web' ? 420 : 280, 
      height: Platform.OS === 'web' ? 300 : 220,
      borderRadius: theme.borderRadius.md,
      marginTop: theme.spacing.md,
      backgroundColor: theme.colors.border
    },
    fotoPerfil: {
      width: 60, 
      height: 60,
      borderRadius: 50,
      alignSelf: "center", 
    },
    modalContainerWrapper: {
      flex: 1
    },
    containerOrdemImagens: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      marginTop: theme.spacing.md, 
      gap: theme.spacing.sm
    },
    ordemImagens: {
      width: 8,
      height: 8,
      borderRadius: 4,
    } 
  })