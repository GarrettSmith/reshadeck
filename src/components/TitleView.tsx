import { DialogButton, staticClasses, Focusable, SimpleModal, PanelSection, PanelSectionRow } from "decky-frontend-lib";
import { FaInfo } from "react-icons/fa";
import { useState, Fragment } from "react";

const Modal = ({ active }: { active?: boolean }) => {
    return (
        <SimpleModal active={active}>
            <PanelSection title="Info">
                <PanelSectionRow>
                    <div>
                        Place any custom shaders in{" "}
                        <pre>~/.local/share/gamescope/reshade/Shaders</pre>
                        so that the .fx files are in the root of the Shaders folder.
                    </div>
                </PanelSectionRow>
                <PanelSectionRow>
                    <div>
                        WARNING: Shaders can lead to dropped frames and possibly even severe performance problems.
                    </div>
                </PanelSectionRow>
            </PanelSection>
        </SimpleModal>
    )
}

export function TitleView({ onDocsClick }: { onDocsClick?: () => {} }) {
    const [showModal, setShowModal] = useState<boolean>(false);

    const onInfoClick = () => {
        setShowModal(true);
    };

    return (
        <Fragment>
            <Focusable
                style={{
                    display: "flex",
                    padding: "0",
                    width: "100%",
                    boxShadow: "none",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
                className={staticClasses.Title}
            >
                <div>Reshadeck</div>
                <DialogButton
                    style={{
                        height: "28px",
                        width: "40px",
                        minWidth: 0,
                        padding: "10px 12px",
                    }}
                    onClick={onInfoClick}
                >
                    <FaInfo style={{ marginTop: "-4px", display: "block" }} />
                </DialogButton>
            </Focusable>
            <Modal active={showModal} />
        </Fragment>
    );
}