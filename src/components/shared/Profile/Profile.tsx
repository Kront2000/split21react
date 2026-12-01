import Button from '@/src/components/shared/Button/Button'
import styles from './Profile.module.css'
import { useEffect, useState } from 'react'
import useToast from '@/src/stores/toast'
import { API_BASE_URL } from '@/src/utils/serverUrl'
import avatar from '@/src/assets/image/avatar.png'


interface UserData {
    id: number
    login: string
    score: number
    role: "player" | "admin"
    is_banned: boolean
}

export default function Profile() {

    const toast = useToast().add

    const [isLogin, setIsLogin] = useState(false)
    const [playerData, setPlayerData] = useState<UserData>()

    async function checkSession() {
        try {
            const response = await fetch(API_BASE_URL + "/user", {
                credentials: "include"
            })
            if (response.status === 401) {
                setIsLogin(false)
                setPlayerData(undefined)
                return
            }
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            const body = await response.json() as UserData
            setPlayerData(body)
            setIsLogin(true)
        } catch {
            toast("Не удалось проверить авторизацию.", "error")
        }
    }

    useEffect(() => {
        checkSession()
    }, [])

    const [isOpen, setIsOpen] = useState(false)

    function handleClick() {
        console.log(isOpen);
        setIsOpen((prev) => !prev);
    }

    async function logOut() {
        try {
            const response = await fetch(API_BASE_URL + "/auth/logout", {
                method: "POST",
                credentials: "include"
            })
            if (!response.ok) {
                toast(await response.text(), "error")
                return
            }
            setIsLogin(false)
            setPlayerData(undefined)
        } catch {
            toast("Не удалось выйти из аккаунта.", "error")
        }
    }

    return (
        <div className={styles.wrapper + " " + (!isLogin ? styles.hidden : " ")}>
            <div className={styles["avatar-and-name"]}>
                <div onClick={handleClick} className={styles.avatar}>
                    <img src={avatar} className={styles.avatar__image} alt="" />
                </div>

                <p className={styles.name + " " + (isOpen ? " " : styles["name--hidden"])}>{playerData?.login}</p>
            </div>

            <div className={styles["main-block"] + " " + (isOpen ? " " : styles['main-block--hidden'])}>
                <div className={styles["main-block__info"]}>
                    <p className={styles["main-block__text"]}>Кол-во побед</p>
                    <div className={styles["main-block__row"]}>
                        <p className={styles["main-block__text"]}>Против ИИ:</p>
                        <p className={styles["main-block__text"]}>{playerData?.score}</p>
                    </div>
                </div>
                {playerData?.role === "admin" && <Button to="/admin" style={{ padding: "2px 5px" }}>Админка</Button>}
                <Button onClick={logOut} style={{ padding: "2px 5px" }}>Выйти</Button>
            </div>


        </div>
    )

}