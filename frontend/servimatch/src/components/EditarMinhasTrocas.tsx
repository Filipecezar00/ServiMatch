import { useEffect, useState } from "react";
import { useMutation,useQueryClient } from "@tanstack/react-query";
import {updateTroca} from "../api/exchange"
import { Alert, View, Pressable, Text, TextInput, Modal, Platform, Keyboard, TouchableWithoutFeedback, ScrollView,StyleSheet } from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import {MaterialCommunityIcons} from "@expo/vector-icons"
import { useAppTheme } from "../styles/theme/useAppTheme";

interface EditarMinhaTroca {
visible:boolean; 
troca:{id:number | null; location:string | null; scheduled_date:string | null} | null; 
onClose:()=>void; 
}

export function EditarMinhaTroca({visible,troca,onClose}:EditarMinhaTroca){
    const [location,setLocation] = useState("")
    const [scheduled_date,setScheduled_date] = useState("")
    const [isDatePickerVisible,setDatePickerVisibility] = useState(false)
    const [errorMsg,setErrorMsg] = useState<string | null>(null);
    const queryClient = useQueryClient()

    const theme = useAppTheme();
    const styles = createStyles(theme);

    useEffect(()=>{
        if(troca){
            setLocation(troca.location || ""); 
            setScheduled_date(troca.scheduled_date || ""); 
            setErrorMsg(null); 
        }
    },[troca,visible])

    const {mutate,isPending} = useMutation({
        mutationFn:({exchangeId,location,scheduled_date}:{exchangeId:number;location:string;scheduled_date:string;})=>
        updateTroca(exchangeId,{location,scheduled_date})    
        ,

        onSuccess:()=>{
            queryClient.invalidateQueries({queryKey:["MinhasTrocas"]})
            Alert.alert("Troca editada com sucesso!")
            onClose();
        }, 
        onError:(error)=>{
            Alert.alert("Erro ao editar troca:",error.message); 
        },
    })

   const handleUpdate=()=>{
    setErrorMsg(null);
    if(!troca?.id){
        return Alert.alert("Selecione um serviço para editar"); 
    }
    if(!location || location.trim().length < 5){
        return Alert.alert("A localização deve possuir no mínimo cinco caracteres"); 
    }

    if(!scheduled_date || scheduled_date.trim().length < 4){
        return Alert.alert("O agendamento deve possuir no mínimo quatro caracteres"); 
    }
    

    mutate({exchangeId:troca.id,location,scheduled_date})
   }

   const handleConfirmDate = (date:Date)=>{
    const dataUtc = date.toISOString().slice(0, 19).replace("T", " ");
    
    setScheduled_date(dataUtc); 
    setDatePickerVisibility(false);    
   }
    
   const handleOpenDatePicker = ()=>{
    Keyboard.dismiss();
    setTimeout(()=>{
     setDatePickerVisibility(true)
    },150); 
   }; 


function converterParaDataLocal(valor: string): Date {
  const normalizado = valor.includes("T")
    ? valor
    : valor.replace(" ", "T");

  const dataUtc = normalizado.endsWith("Z")
    ? normalizado
    : `${normalizado}Z`;

  return new Date(dataUtc);
}

function formatarDataLocal(valor: string): string {
  if (!valor) return "";

  const data = converterParaDataLocal(valor);

  if (Number.isNaN(data.getTime())) {
    return valor;
  }

  return data.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}


  return(
    <Modal visible={visible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>

         <View style={styles.modalContainer}>

         {errorMsg&&(
          <View style={styles.errorBox}>
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.textSecondary}/>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
         )}
           <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={{textAlign:"center",fontWeight:"600",marginBottom:15}}>
                Editar Agendamento
            </Text>
            <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Editar Localização"
            placeholderTextColor="#838383"
            style={[styles.input,Platform.OS === 'web' && {outlineStyle:'none'} as any,errorMsg && !location && {borderColor:theme.colors.error}]}
            />
            <Pressable onPress={handleOpenDatePicker} 
            style={[styles.datePickerBtn,Platform.OS === 'web' && {borderColor:theme.colors.primary},errorMsg&&!scheduled_date&&{borderColor:theme.colors.error}]}
            >   
            <Text>{scheduled_date?`Data: ${formatarDataLocal(scheduled_date)}`:"Selecionar Data e horário"}</Text>
            </Pressable>



            <DateTimePickerModal
            isVisible={isDatePickerVisible}
            mode="datetime"
            display={Platform.OS ==="ios"?"inline":"spinner"}
            onConfirm={handleConfirmDate}
            onCancel={()=>setDatePickerVisibility(false)}
            confirmTextIOS="Confirmar"
            cancelTextIOS="Cancelar"
            textColor={theme.colors.textPrimary}
            themeVariant={theme.colors.background==='#1f2937' ? 'dark' : 'light'}
            isDarkModeEnabled={false}
            />

            <Pressable onPress={handleUpdate} disabled={isPending} style={{padding:10,backgroundColor:"#2298af",marginBottom:8}}>
                <Text style={{textAlign:"center",color:"#ffffff"}}>{isPending ? "Salvando...":"Salvar Alterações"}</Text>
            </Pressable>
            
            <Pressable onPress={onClose} style={{padding:10}}>
                <Text style={{textAlign:"center",color:"#666"}}>Cancelar</Text>
            </Pressable>
        </ScrollView>
      </View>
    </TouchableWithoutFeedback>
  </View>
</Modal>     
  )
}

const createStyles = (theme:ReturnType<typeof useAppTheme>) => StyleSheet.create({
modalOverlay:{
  flex:1,
  backgroundColor:"rgba(0,0,0,0.65)",
  justifyContent:"center",
  alignItems:"center",
  padding:theme.spacing.lg,
},
modalContainer:{
  width:"100%",
  maxWidth:480,
  backgroundColor:theme.colors.surface,
  borderRadius: theme.borderRadius.lg,
  borderWidth: 1,
  borderColor: theme.colors.border,
  ...(Platform.OS === 'web' && {
      boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.4)',
    } as any),
  },
  title:{
    fontSize:20,
    fontWeight:"700",
    color:theme.colors.textPrimary,
  },
  errorBox:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:'center',
    backgroundColor:'#FDE8E8',
    padding:theme.spacing.sm,
    borderRadius:theme.borderRadius.md,
    marginBottom:theme.spacing.md,
    gap:8
  },
  errorText:{
    color:theme.colors.error,
    fontSize:13,
    fontWeight:'600',
  },
  input:{
    borderWidth:1,
    borderColor:theme.colors.border,
    borderRadius:theme.borderRadius.md,
    padding:theme.spacing.md,
    backgroundColor:theme.colors.background,
    color:theme.colors.textPrimary,
    fontSize:15,
    marginBottom:theme.spacing.md,
  },
  datePickerBtn:{
    flexDirection:"row",
    alignItems:"center",
    gap:8,
    borderWidth:1,
    borderColor:theme.colors.border,
    padding:theme.spacing.md,
    marginBottom:theme.spacing.md,
    borderRadius:theme.borderRadius.md,
    backgroundColor:theme.colors.background,
  },


}); 
