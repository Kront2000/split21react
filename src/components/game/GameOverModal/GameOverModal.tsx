import styles from './GameOverModal.module.css'
import Button from '@/src/components/shared/Button/Button'

import { ReactNode } from 'react'

interface Props {
    message: string
    show: boolean
    onClick?: () => void,
    children?: ReactNode
    img?: string
}

export default function GameModal({message, show, onClick, children, img}: Props){
    return (
        <div onClick={onClick} className={styles.overlay + " " + (show == true ?  " " : styles.hidden)}>
            <div className={styles.modal}>
                {img && <img className={styles.modal__img} src={img} alt="" />}
                <p className={styles.text}>{message}</p>
                {children}
            </div>
        </div>
    )
}