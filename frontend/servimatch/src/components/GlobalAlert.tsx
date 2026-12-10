import React,{createContext,useContext,useState} from 'react';
import {View,Text,Pressable,Modal,StyleSheet,Platform,Alert as RNAlert} from 'react-native';
import Toast from 'react-native-toast-message';
import { useAppTheme } from '../styles/theme/useAppTheme';

type AlertButton = {text:string;onPress?:()=>void;style?:'cancel'|'destructive'|'default'};
type AlertOptions = {title:string; message?:string;buttons?:AlertButton[];type?:'success'|'error'|'info'};

const AlertContext = createContext<{showAlert:(opts:AlertOptions)=>void}>({showAlert:()=>{}});

export const useGlobalAlert = () => useContext(AlertContext); 

export function GlobalAlertProvider({children}:{children:React.ReactNode}){
    const [visible,setVisible] = useState(false);
    const [config,setConfig] = useState<AlertOptions | null>(null);
    const theme = useAppTheme(); 
    const styles = createStyles(theme); 

    const showAlert = ({title,message,buttons,type='info'}:AlertOptions)=>{
        if(Platform.OS !== 'web' && buttons && buttons.length > 1){
            RNAlert.alert(title,message,buttons as any);
            return;
        }
        if(buttons && buttons.length >1){
        setConfig({title,message,buttons,type});
        setVisible(true);
        return;
        }
          const toastType = type === 'error' ? 'error' : type === 'success' ? 'success' : 'info';
          const onHide = buttons?.[0]?.onPress;
          Toast.show({
                type:toastType,
                text1:title,
                text2:message,
                visibilityTime:4000,
                onHide
            });         
    };
    return(
        <AlertContext.Provider value={{showAlert}}>
            {children}
            <Toast/>
            <Modal visible={visible} transparent animationType='fade' onRequestClose={()=>setVisible(false)}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <Text style={styles.title}>{config?.title}</Text>
                    {config?.message && <Text style={styles.message}>{config.message}</Text>}
                    <View style={styles.buttonRow}>
                        {config?.buttons?.map((btn,index)=>(
                            <Pressable
                            key={index}
                            onPress={()=>{
                                setVisible(false);
                                btn.onPress?.();
                            }}
                            style={({pressed})=>[
                                styles.button,
                                btn.style === 'destructive' && styles.buttonDestructive,
                                btn.style === 'cancel' && styles.buttonCancel,
                                pressed && Platform.OS === 'web' && {opacity:0.8},
                                Platform.OS === 'web' && {cursor:"pointer"} as any
                            ]}
                            >
                                <Text
                                style={[styles.buttonText,btn.style === 'cancel' && styles.textCancel]}
                                >
                                    {btn.text}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </View>
            </View>
            </Modal>
        </AlertContext.Provider>
    )
}
const createStyles = (theme:ReturnType<typeof useAppTheme>)=>StyleSheet.create({
overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
container: { width: '100%', maxWidth: 400, backgroundColor: theme.colors.surface, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: theme.colors.border },
title: { fontSize: 18, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: 8, textAlign: 'center' },
message: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 20, textAlign: 'center', lineHeight: 20 },
buttonRow: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
button: { flex: 1, paddingVertical: 12, borderRadius: 8, backgroundColor: theme.colors.primary, alignItems: 'center' },
buttonDestructive: { backgroundColor: theme.colors.error },
buttonCancel: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.border },
buttonText: { color: '#fff', fontWeight: 'bold' },
textCancel: { color: theme.colors.textPrimary },
});