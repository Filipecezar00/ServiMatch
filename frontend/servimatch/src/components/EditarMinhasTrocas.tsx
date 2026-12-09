import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTroca } from "../api/exchange";
import {View, Pressable, Text, TextInput, Modal, Platform, Keyboard, TouchableWithoutFeedback, ScrollView, StyleSheet } from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "../styles/theme/useAppTheme";
import { useGlobalAlert } from "../components/GlobalAlert";

interface EditarMinhaTrocaProps {
  visible: boolean; 
  troca: { id: number | null; location: string | null; scheduled_date: string | null } | null; 
  onClose: () => void; 
}

export function EditarMinhaTroca({ visible, troca, onClose }: EditarMinhaTrocaProps) {
    const [location, setLocation] = useState("");
    const [scheduled_date, setScheduled_date] = useState("");
    const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    
    const {showAlert} = useGlobalAlert();
    const queryClient = useQueryClient();
    const theme = useAppTheme();
    const styles = createStyles(theme);

    useEffect(() => {
        if (troca) {
            setLocation(troca.location || ""); 
            setScheduled_date(troca.scheduled_date || ""); 
            setErrorMsg(null); 
        }
    }, [troca, visible]);

    const { mutate, isPending } = useMutation({
        mutationFn: ({ exchangeId, location, scheduled_date }: { exchangeId: number; location: string; scheduled_date: string; }) =>
            updateTroca(exchangeId, { location, scheduled_date }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["MinhasTrocas"] });
            showAlert({
            title:"Sucesso",
            message:"Troca editada com sucesso!",
            type:"success"
            });
            onClose();
        }, 
        onError: (error: any) => {
            setErrorMsg(error.message || "Erro ao editar troca"); 
        },
    });

    const handleUpdate = () => {
        setErrorMsg(null);
        
        if (!troca?.id) {
            return setErrorMsg("Selecione um serviço para editar."); 
        }
        if (!location || location.trim().length < 5) {
            return setErrorMsg("A localização deve possuir no mínimo 5 caracteres."); 
        }
        if (!scheduled_date || scheduled_date.trim().length < 4) {
            return setErrorMsg("Por favor, selecione uma data e horário válidos."); 
        }
        
        mutate({ exchangeId: troca.id, location, scheduled_date });
    }

    const handleConfirmDate = (date:Date|string) => {
      try{
        const dateObj = date instanceof Date ? date:new Date(date);
        if(isNaN(dateObj.getTime())){
          throw new Error("Data inválida");
        }
        const dataUtc = dateObj.toISOString().slice(0, 19).replace("T", " ");
        setScheduled_date(dataUtc); 
      }catch(error){
        console.error('Erro ao converter data:',error);
        if(typeof date === 'string'){
          setScheduled_date(date);
        }
      }finally{
        setDatePickerVisibility(false);
      }
  
    }
    
    const handleOpenDatePicker = () => {
        Keyboard.dismiss();
        setTimeout(() => {
            setDatePickerVisibility(true);
        }, 150); 
    }; 

    function converterParaDataLocal(valor: string): Date {
        const normalizado = valor.includes("T") ? valor : valor.replace(" ", "T");
        const dataUtc = normalizado.endsWith("Z") ? normalizado : `${normalizado}Z`;
        return new Date(dataUtc);
    }

    function formatarDataLocal(valor: string): string {
        if (!valor) return "";
        const data = converterParaDataLocal(valor);
        if (Number.isNaN(data.getTime())) return valor;
        return data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    }

    return (
        <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={styles.modalContainer}>
                        
                        {errorMsg && (
                            <View style={styles.errorBox}>
                                <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error} />
                                <Text style={styles.errorText}>{errorMsg}</Text>
                            </View>
                        )}
                        
                        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                            
                            <View style={styles.header}>
                                <Text style={styles.title}>Editar Agendamento</Text>
                                <Pressable
                                    onPress={onClose}
                                    style={() => [
                                        styles.closeBtn,
                                        Platform.OS === 'web' && { cursor: 'pointer' } as any
                                    ]}
                                >
                                    <MaterialCommunityIcons name="close" size={24} color={theme.colors.textSecondary} />
                                </Pressable>
                            </View>

                            <Text style={styles.label}>Localização</Text>
                            <TextInput
                                value={location}
                                onChangeText={setLocation}
                                placeholder="Ex: Biblioteca Central"
                                placeholderTextColor={theme.colors.textSecondary}
                                style={[
                                    styles.input,
                                    Platform.OS === 'web' && { outlineStyle: 'none' } as any,
                                    errorMsg && !location && { borderColor: theme.colors.error }
                                ]}
                            />

                            <Text style={styles.label}>Data e Horário</Text>
                            <Pressable 
                                onPress={handleOpenDatePicker} 
                                style={() => [
                                    styles.datePickerBtn,
                                    Platform.OS === 'web' && { cursor: 'pointer' } as any,
                                    errorMsg && !scheduled_date && { borderColor: theme.colors.error }
                                ]}
                            >   
                                <Text style={styles.dateText}>
                                    {scheduled_date ? formatarDataLocal(scheduled_date) : "Selecionar Data e horário"}
                                </Text>
                              {Platform.OS==='web'?(
                              <View style={[styles.datePickerBtn,errorMsg && !scheduled_date && {borderColor:theme.colors.error}]}>
                              <MaterialCommunityIcons name="calendar-clock" size={20} color={theme.colors.textSecondary} />
                                <input
                                type="datetime-local"
                                step="60"
                                value={scheduled_date.replace(" ","T").slice(0,16)}
                                onChange={(e)=>{
                                  const val = e.target.value;
                                  if(val){
                                    const dataBanco = new Date(val).toISOString().slice(0,19).replace("T"," ");
                                    setScheduled_date(dataBanco);
                                  }
                                }}
                                style={{
                                  background:'transparent',
                                  border:'none',
                                  color:theme.colors.textPrimary,
                                  fontSize:15,
                                  outline:'none',
                                  flex:1,
                                  width:'100%',
                                  colorScheme:theme.colors.background === '#1f2937' ? 'dark' : 'light'
                                } as any}
                                />
                                </View>
                              ):(
                                <>
                                <Pressable onPress={handleOpenDatePicker}
                                style={[styles.datePickerBtn,
                                errorMsg && !scheduled_date && {borderColor:theme.colors.error}
                                ]}
                                >
                                 <MaterialCommunityIcons name="calendar-clock" size={20} color={theme.colors.textSecondary}/>
                                 <Text style={styles.dateText}>
                                  {scheduled_date ? formatarDataLocal(scheduled_date):"Selecionar Data e horário"}
                                 </Text> 
                                </Pressable>
                                <DateTimePickerModal
                                isVisible={isDatePickerVisible}
                                mode="datetime"
                                display={Platform.OS === "ios" ? "inline" : Platform.OS === 'android' ? "spinner":'default'}
                                onConfirm={handleConfirmDate}
                                onCancel={() => setDatePickerVisibility(false)}
                                confirmTextIOS="Confirmar"
                                cancelTextIOS="Cancelar"
                                textColor={theme.colors.textPrimary}
                                themeVariant={theme.colors.background === '#1f2937' ? 'dark' : 'light'}
                                isDarkModeEnabled={false}
                                />
                                </>
                              )}
                          </Pressable>
                            <View style={styles.containerBtns}>
                                <Pressable 
                                    onPress={onClose} 
                                    style={() => [
                                        styles.btnCancelar,
                                        Platform.OS === 'web' && { cursor: 'pointer' } as any
                                    ]}
                                >
                                    <Text style={styles.textBtnCancelar}>Cancelar</Text>
                                </Pressable>

                                <Pressable 
                                    onPress={handleUpdate} 
                                    disabled={isPending} 
                                    style={() => [
                                        styles.btnSalvar,
                                        Platform.OS === 'web' && { cursor: isPending ? 'default' : 'pointer' } as any
                                    ]}
                                >
                                    <Text style={styles.textBtnSalvar}>
                                        {isPending ? "Salvando..." : "Salvar Alterações"}
                                    </Text>
                                </Pressable>
                            </View>

                        </ScrollView>
                    </View>
                </TouchableWithoutFeedback>
            </View>
        </Modal>     
    )
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.65)",
        justifyContent: "center",
        alignItems: "center",
        padding: theme.spacing.lg,
    },
    modalContainer: {
        width: "100%",
        maxWidth: 480,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.lg, 
        ...(Platform.OS === 'web' && {
            boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.4)',
        } as any),
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: theme.spacing.lg,
    },
    title: {
        fontSize: 20,
        fontWeight: "700",
        color: theme.colors.textPrimary,
    },
    closeBtn: {
        padding: 4,
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: theme.colors.textPrimary,
        marginBottom: theme.spacing.xs,
    },
    input: {
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadius.md,
        padding: theme.spacing.md,
        backgroundColor: theme.colors.background,
        color: theme.colors.textPrimary,
        fontSize: 15,
        marginBottom: theme.spacing.md,
    },
    datePickerBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
        borderRadius: theme.borderRadius.md,
        backgroundColor: theme.colors.background,
    },
    dateText: {
        color: theme.colors.textPrimary,
        fontSize: 15,
    },
    containerBtns: {
        flexDirection: "row",
        gap: theme.spacing.md,
        marginTop: theme.spacing.sm,
    },
    btnSalvar: {
        flex: 1,
        paddingVertical: theme.spacing.md,
        backgroundColor: theme.colors.primary,
        borderRadius: theme.borderRadius.md,
        alignItems: "center",
        justifyContent: "center",
    },
    textBtnSalvar: {
        textAlign: "center",
        color: theme.colors.surface,
        fontWeight: "700",
    },
    btnCancelar: {
        flex: 1,
        paddingVertical: theme.spacing.md,
        backgroundColor: theme.colors.error,
        borderRadius: theme.borderRadius.md,
        alignItems: "center",
        justifyContent: "center",
    },
    textBtnCancelar: {
        textAlign: "center",
        color: theme.colors.surface,
        fontWeight: "700",
    },
    errorBox: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: 'center',
        backgroundColor: '#FDE8E8',
        padding: theme.spacing.sm,
        borderRadius: theme.borderRadius.md,
        marginBottom: theme.spacing.md,
        gap: 8
    },
    errorText: {
        color: theme.colors.error,
        fontSize: 13,
        fontWeight: '600',
    },
});