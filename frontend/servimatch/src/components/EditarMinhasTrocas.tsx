import { useEffect, useState } from "react";
import { useMutation,useQueryClient } from "@tanstack/react-query";
import {updateTroca} from "../api/exchange"
import { TrocaEditada } from "../types/exchangeTypes";
import { Alert, View, Pressable, Text, TextInput, Modal, Platform, Keyboard, TouchableWithoutFeedback, ScrollView } from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";



interface EditarMinhaTroca {
visible:boolean; 
troca:{id:number | null; location:string | null; scheduled_date:string | null} | null; 
onClose:()=>void; 
}

export function EditarMinhaTroca({visible,troca,onClose}:EditarMinhaTroca){
    const [location,setLocation] = useState("")
    const [scheduled_date,setScheduled_date] = useState("")
    const [isDatePickerVisible,setDatePickerVisibility] = useState(false)

    const queryClient = useQueryClient()

    useEffect(()=>{
        if(troca){
            setLocation(troca.location || ""); 
            setScheduled_date(troca.scheduled_date || ""); 
        }
    },[troca])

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
        <View style={{
            flex:1,
            backgroundColor:"rgba(0,0,0,0.5)",
            justifyContent:"center",
            alignItems:'center'
        }}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>

         <View style={{
            width:"90%",
            backgroundColor:"#fff",
            padding:20,
            borderRadius:8,
         }}>

           <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={{textAlign:"center",fontWeight:"600",marginBottom:15}}>
                Editar Agendamento
            </Text>
            <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Editar Localização"
            placeholderTextColor="#838383"
            style={{borderWidth:1,borderColor:"#ccc",padding:8,marginBottom:12}}
            />


            <Pressable onPress={handleOpenDatePicker} 
            style={{borderWidth:1,borderColor:"#ccc",padding:12,marginBottom:12,borderRadius:4}}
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
            textColor="#000000"
            themeVariant="light"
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
