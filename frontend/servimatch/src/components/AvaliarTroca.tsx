import { useState, useEffect } from "react";
import {useMutation, useQueryClient } from "@tanstack/react-query";
import { View, Modal, Text, Pressable, TextInput,StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { avaliarTroca } from "../api/reviews";
import { useAppTheme } from "../styles/theme/useAppTheme";
import { AvaliarTrocaProps, Review } from "../types/reviews";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthStore } from "../stores/useAuthStore";
import { useGlobalAlert } from "../components/GlobalAlert";
export function AvaliarTroca({
  visible,
  troca,
  onClose,
  onSuccess,
}: AvaliarTrocaProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const {showAlert} = useGlobalAlert();
  const [isRating, setIsRating] = useState<number | null>(null);
  const [isNotes, setIsNotes] = useState("");
  const [errorMsg,setErrorMsg] = useState<string | null>(null); 

  const usuarioLogadoId = useAuthStore((auth) => auth.usuario?.id);

  const queryClient = useQueryClient();
  const { mutate, isPending} = useMutation({
    mutationFn: ({
      exchangeId,
      payload,
    }: {
      exchangeId: number;
      payload: { reviewedId: number; rating: number; comment?: string };
    }) => avaliarTroca(exchangeId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["MinhasTrocas"] });
      queryClient.invalidateQueries({queryKey:["MeusReviews",usuarioLogadoId]})
      showAlert({
        title:"Sucesso",
        message:"Avaliação realizada com sucesso",
        type:"success"
      })
      onSuccess();
      onClose();
    },
    onError: (erro) => {
      return showAlert({
        title:"Erro ao concluir troca",
        message:erro?.message || "Tente novamente mais tarde",
        type:"error"
      });
    },
  });

  useEffect(() => {
    if (visible) {
      setIsRating(null);
      setIsNotes("");
      setErrorMsg(null);
    }
  }, [visible, troca]);

  const handleAvaliar = () => {
    setErrorMsg(null);
    if (!troca?.id) {
      return showAlert({
      title:"Atenção",
      message:"Selecione uma troca válida",
      type:"error"
      });
    }
    if (isRating===null || isRating < 1 || isRating>5) {
      return showAlert({
      title:"Atenção",
      message:"Sessão expirada. Faça login novamente.",
      type:"error"
      });
    }
    if (!usuarioLogadoId) {
      return showAlert({
        title:"Atenção",
        message:"Sessão do usuário não encontrada.Faça login novamente",
        type:'info'
    });
    }

    if(!isNotes.trim()){
      return setErrorMsg("Por favor, escreva um comentário para enviar a avaliação.");
    }

    const reviewedId =
      usuarioLogadoId === troca.proposer_id
        ? troca.receiver_id
        : troca.proposer_id;

    mutate({
      exchangeId: troca.id,
      payload: {
        reviewedId,
        rating: isRating,
        comment: isNotes,
      },
    });
  };

  const estrelas = [1, 2, 3, 4, 5];

  return (
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS ==="ios" ? "padding" : "height"}>
    <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.modalContainer}>
          <Text style={styles.titulo}>Avalie sua experiência</Text>
          <Text style={styles.subtitulo}>Como foi sua troca com essa pessoa?</Text>
          {errorMsg && (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error}/>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}
          <View style={styles.ContainerEstrelas}>
          {estrelas.map((estrela) => {
            const avaliacao = estrela <= (isRating ?? 0);
            return (
              <View key={estrela}>
                <Pressable onPress={() => setIsRating(estrela)} style={styles.estrelas} accessibilityRole="button" accessibilityLabel={`${estrela} ${estrela===1 ? "estrela":"estrelas"}`}>
                  <MaterialCommunityIcons
                    name="star"
                    size={32}
                    color={avaliacao ? "#e4a614" : "#a09f9f"}
                  />
                </Pressable>
              </View>
              
            );
          })}
          </View>
          <TextInput
            value={isNotes}
            placeholder="Adicione um comentário (min:10 - max:200)"
            placeholderTextColor={theme.colors.textSecondary}
            onChangeText={setIsNotes}
            multiline
            editable={!isPending}
            maxLength={250}
            style={styles.input}
          />
        <View style={styles.containerBtns}>
        <Pressable onPress={() => onClose()} style={styles.btnCancelar} disabled={isPending}>
          <Text style={styles.textBtnCancelar}>Cancelar</Text>
        </Pressable>
          <Pressable onPress={handleAvaliar} disabled={isPending} style={styles.btnConfirmar}>
          <Text style={styles.textBtnConfirmar}>{isPending ? "Salvando..." : "Confirmar Avaliação"}</Text>
        </Pressable>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </Modal>
  );
} 
const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
StyleSheet.create({
modalOverlay:{
flex: 1,
backgroundColor:"rgba(0,0,0,0.65)",
justifyContent: "center",
alignItems:'center',
padding:theme.spacing.lg,
}, 
scrollContainer:{
  flexGrow:1, 
  justifyContent:"center", 
  paddingVertical:theme.spacing.md,
  alignItems:"center",
  width:'100%'
}, 
modalContainer:{
width:"100%", 
maxWidth:480,
backgroundColor:theme.colors.surface, 
padding:theme.spacing.xl,
borderRadius:theme.borderRadius.lg,
borderWidth:1,
borderColor:theme.colors.border,
...(Platform.OS === 'web' && {
  boxShadow:'0px 8px 24px rgba(0,0,0,0.4)'
} as any)
}, 
textCompletado:{
  fontSize:16, 
  color:theme.colors.textPrimary, 
  marginBottom:theme.spacing.lg
}, 
ContainerEstrelas:{
  flexDirection:"row", 
  justifyContent:"center", 
  alignItems:"center", 
  marginTop:theme.spacing.lg,
  marginBottom:theme.spacing.md
}, 
estrelas:{
  padding:theme.spacing.xs
},
input:{
  minHeight:110,
  textAlignVertical:"top", 
  backgroundColor:theme.colors.surface,
  borderColor:theme.colors.border,
  borderWidth:1,
  borderRadius:theme.borderRadius.md,
  padding:theme.spacing.md, 
  color:theme.colors.textPrimary,
  fontSize:14
}, 
btnConfirmar:{
flex:1,
minHeight:48,
backgroundColor:theme.colors.primary, 
borderColor:theme.colors.border,
paddingHorizontal:theme.spacing.md,
paddingVertical:theme.spacing.sm,
borderRadius:theme.borderRadius.md,
alignItems:"center",
justifyContent:"center"
}, 
textBtnConfirmar:{
color:theme.colors.surface
}, 
btnCancelar:{
minHeight:48, 
flex:1,
backgroundColor:theme.colors.error,  
borderColor:theme.colors.border,
paddingHorizontal:theme.spacing.md,
paddingVertical:theme.spacing.sm,
borderRadius:theme.borderRadius.md,
alignItems:"center", 
justifyContent:"center",
}, 
textBtnCancelar:{
color:theme.colors.surface
},
containerBtns:{
  flexDirection:"row",
  gap:theme.spacing.sm, 
  marginTop:theme.spacing.lg
}, 
titulo:{
  fontSize:22,
  fontWeight:"700", 
  color:theme.colors.textPrimary, 
  textAlign:"center"
}, 
subtitulo:{
  fontSize:14,
  color:theme.colors.textSecondary, 
  textAlign:"center", 
  marginTop:theme.spacing.xs
},
errorBox:{
flexDirection:"row",
alignItems:"center",
justifyContent:"center",
backgroundColor:"#FDE8E8",
padding:theme.spacing.sm,
borderRadius:theme.borderRadius.md,
marginTop:theme.spacing.md,
gap:8
},
errorText:{
color:theme.colors.error,
fontSize:13,
fontWeight:"600",
}
})