import LaurelWreath from '@/src/components/icons/LaurelWreath'
import styles from './Leaderboard.module.css'
import LeaderRow from '@/src/components/leaderBoard/LeaderRow/LeaderRow'
import { useEffect, useState } from 'react'
import Card from '@/src/components/shared/Card/Card'
import Loader from '@/src/components/shared/Loader/Loader'
import useToast from '@/src/stores/toast'
import Button from '@/src/components/shared/Button/Button'
import { API_BASE_URL } from '@/src/utils/serverUrl'

interface LeaderList {
    id: number,
    rating_pvp: number,
    rating_ai: number,
    users: {
        login: string
    }
}

export default function Leaderboard() {

    const toast = useToast().add

    async function fetchLeader(type: "pvp" | "ai") {
        setLeaderList(undefined)
        try {
            const response = await fetch(API_BASE_URL + "/user/score/" + type)
            const responseText = await response.text()
            if (response.ok) {
                setLeaderList(JSON.parse(responseText))
                console.log(leaderList)
            } else {
                toast(responseText, "error")
                setLeaderList([])
            }
        } catch {
            toast("Не удалось выполнить запрос", "error")
            setLeaderList([])
        }

    }

    const [leaderList, setLeaderList] = useState<LeaderList[]>()
    const [type, setType] = useState<"pvp" | "ai">("pvp")
    useEffect(() => {
        fetchLeader(type)
    }, [type])

    return (
        <div className={styles.main}>
            <div className={styles.title}>
                <p className={styles.title__text}>Зал славы</p>
                <LaurelWreath className={styles["title__wreath-left"]} />
                <LaurelWreath className={styles["title__wreath-right"]} />
            </div>

            <div className={styles["buttons-menu"]}>
                <Button onClick={() => setType("pvp")} style={{background: "none", border: type == "pvp" ? "solid 1px #DEDEDE" : "none"}}>PVP</Button>
                <Button onClick={() => setType("ai")} style={{background: "none", border: type == "ai" ? "solid 1px #DEDEDE" : "none"}}>AI</Button>
            </div>
            <div className={styles["leader-board--blue"]}>
                {leaderList && leaderList.map((player, index) =>
                    <LeaderRow key={player.id} place={index + 1} name={player.users.login} score={type == "pvp" ? player.rating_pvp : player.rating_ai} />
                )}
                {!leaderList && <Loader />}
            </div>
        </div>
    )
}