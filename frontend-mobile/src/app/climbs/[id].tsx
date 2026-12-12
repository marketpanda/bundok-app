import { useLocalSearchParams } from "expo-router"
import { View, Text, StyleSheet } from "react-native"

export default function ClimbsDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()

    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                Climb Details
            </Text>
            <Text>Climb ID: { id }</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        gap: 12
    },
    title: {
        fontSize: 24,
        fontWeight: "700"
    }
})