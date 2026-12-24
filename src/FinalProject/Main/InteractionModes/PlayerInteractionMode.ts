import {
    ADOMPointerMoveInteraction,
    ADragInteraction,
    AInteractionEvent,
    AKeyboardInteraction,
    AParticle,
    ASerializable,
    NodeTransform3D,
    Particle3D,
    Vec2,
    Vec3,
    AWheelInteraction,
    Quaternion,
    V3,
} from "../../../anigraph";
import {
    ABasicSceneController,
    ASceneInteractionMode,
} from "../../../anigraph/starter";
import type { HasInteractionModeCallbacks } from "../../../anigraph";
import {
    BaseSceneModel,
    CharacterInterface,
    CharacterModel,
    CharacterModelInterface,
} from "../../HelperClasses";

interface HasPosition3D {
    position: Vec3;
}

@ASerializable("PlayerInteractionMode")
export class PlayerInteractionMode extends ASceneInteractionMode {
    /**
     * You may want to define some parameters to adjust the speed of controls...
     */
    mouseMovementSpeed: number = 3;
    keyboardMovementSpeed: number = 0.1;
    cameraOrbitSpeed: number = 3;

    cameraTarget!: CharacterModel;

    /** Can be "forward" | "backward" */
    currentMovement = ""

    /** Can be "rotate left" | "rotate right" */
    currentRotation = ""

    /** Can be "jump" */
    currentJump = ""

    velocity: Vec3 = V3([0,0,0])
    lastJump: number = 0

    get camera() {
        return this.cameraModel.camera;
    }

    constructor(
        owner?: ABasicSceneController,
        name?: string,
        interactionCallbacks?: HasInteractionModeCallbacks,
        ...args: any[]
    ) {
        super(name, owner, interactionCallbacks, ...args);
        // this.reset();
    }

    target!: AParticle<Vec3>;
    lastUpdateTime!: number;

    reset() {
        // You can reset the control mode here
        // this.camera.pose = NodeTransform3D.LookAt(
        //     this.cameraTarget.position.plus(Vec3.UnitZ().times(3)),
        //     this.cameraTarget.position,
        //     Vec3.UnitY()
        // );
    }

    /**
     * This gets called immediately before the interaction mode is activated. For now, we will call reset()
     * @param args
     */
    beforeActivate(...args: any[]) {
        super.beforeActivate(...args);
        this.reset();
    }

    /**
     * Create an instance in a single call, instead of calling new followed by init
     * @param owner
     * @param args
     * @returns {ASceneInteractionMode}
     * @constructor
     */
    static Create(owner: ABasicSceneController, ...args: any[]) {
        let controls = new this();
        controls.init(owner);
        return controls;
    }

    onWheelMove(event: AInteractionEvent, interaction: AWheelInteraction) {
        let zoom = (event.DOMEvent as WheelEvent).deltaY;
        console.log(`Wheel moved! deltaY: ${zoom}`);
    }

    onMouseMove(
        event: AInteractionEvent,
        interaction: ADOMPointerMoveInteraction
    ) {
        // console.log(`mouse move! ${event}`);
    }

    onKeyDown(event: AInteractionEvent, interaction: AKeyboardInteraction) {
        let localY = this.cameraTarget.transform.rotation.getLocalY();

        // Move forward or backward
        if (interaction.keysDownState["w"]) {
            this.currentMovement = "forward"

            // let moveDirection = 1;
            // this.velocity.x += localY.x * this.keyboardMovementSpeed * moveDirection;
            // this.velocity.y += localY.y * this.keyboardMovementSpeed * moveDirection;
            // this.velocity.z += localY.z * this.keyboardMovementSpeed * moveDirection;

        } else if (interaction.keysDownState["s"]) {
            this.currentMovement = "backward"

            // let moveDirection = -1;
            // this.velocity.x += localY.x * this.keyboardMovementSpeed * moveDirection;
            // this.velocity.y += localY.y * this.keyboardMovementSpeed * moveDirection;
            // this.velocity.z += localY.z * this.keyboardMovementSpeed * moveDirection;
        }

        if (interaction.keysDownState["x"]) {
            this.currentJump = "jump"
        }

        
        if (interaction.keysDownState["a"]) {
            this.currentRotation = "rotate left"
        } else if (interaction.keysDownState["d"]) {
            this.currentRotation = "rotate right"
        }
    }

    onKeyUp(event: AInteractionEvent, interaction: AKeyboardInteraction) {
        if (!interaction.keysDownState["w"]) {
        }
        if (!interaction.keysDownState["a"]) {
        }
        if (!interaction.keysDownState["s"]) {
        }
        if (!interaction.keysDownState["d"]) {
        }
        if (!interaction.keysDownState["r"]) {
        }
        if (!interaction.keysDownState["f"]) {
        }
    }

    onDragStart(event: AInteractionEvent, interaction: ADragInteraction): void {
        /**
         * Here we will track some interaction state. Specifically, the last cursor position.
         */
        interaction.setInteractionState("lastCursor", event.ndcCursor);
    }
    onDragMove(event: AInteractionEvent, interaction: ADragInteraction): void {
        if (!event.ndcCursor) {
            return;
        }
        let mouseMovement = event.ndcCursor.minus(
            interaction.getInteractionState("lastCursor")
        );
        interaction.setInteractionState("lastCursor", event.ndcCursor);

        let movementX = mouseMovement.x * this.mouseMovementSpeed;
        let movementY = mouseMovement.y * this.mouseMovementSpeed;
        this.cameraTarget.position = this.cameraTarget.position.plus(
            new Vec3(movementX, movementY, 0)
        );
        this.camera.transform.position = this.camera.position.plus(
            new Vec3(movementX, movementY, 0)
        );
    }
    onDragEnd(event: AInteractionEvent, interaction: ADragInteraction): void {
        let cursorWorldCoordinates: Vec2 | null = event.ndcCursor;
        let dragStartWorldCoordinates: Vec2 | null =
            interaction.dragStartEvent.ndcCursor;
    }

    /**
     * This would be a good place to implement the time update of any movement filters
     * @param t
     * @param args
     */
    timeUpdate(t: number, ...args: any[]) {
        // Update time and calculate delta
        const deltaTime = t - (this.lastUpdateTime || t);
        this.lastUpdateTime = t;


        /*
         * MOVING THE PLAYER
         */

        // Update vertical velocity
        this.velocity.z -= 9.8 * deltaTime
        if (this.cameraTarget.position.z === 0) {
            this.velocity.z = Math.max(0, this.velocity.z)
        }

        // Update position
        this.cameraTarget.position = V3(
            this.cameraTarget.position.x + this.velocity.x * deltaTime,
            this.cameraTarget.position.y + this.velocity.y * deltaTime,
            Math.max(0, this.cameraTarget.position.z + this.velocity.z * deltaTime)
        )

        // Decrease velocity
        this.velocity.x = Math.max(0, this.velocity.x - 0.1)
        this.velocity.y = Math.max(0, this.velocity.y - 0.1)
        // this.velocity.z = Math.max(0, this.velocity.z - 0.1)
        console.log(`${this.velocity}`)



        let local_y = this.cameraTarget.transform.rotation.getLocalY();
        let local_z = this.cameraTarget.transform.rotation.getLocalZ();

        if (this.currentMovement === "forward") {
            let moveDirection = 1;
            this.cameraTarget.position.x += local_y.x * this.keyboardMovementSpeed * moveDirection;
            this.cameraTarget.position.y += local_y.y * this.keyboardMovementSpeed * moveDirection;
            this.cameraTarget.position.z += local_y.z * this.keyboardMovementSpeed * moveDirection;
        } else if (this.currentMovement === "backward") {
            let moveDirection = -1;
            this.cameraTarget.position.x += local_y.x * this.keyboardMovementSpeed * moveDirection;
            this.cameraTarget.position.y += local_y.y * this.keyboardMovementSpeed * moveDirection;
            this.cameraTarget.position.z += local_y.z * this.keyboardMovementSpeed * moveDirection;
        }

        let deltaJump = t - this.lastJump
        if (this.currentJump === "jump" && deltaJump > 1) {
            let moveDirection = 1;
            this.velocity.x += local_z.x * 5 * moveDirection;
            this.velocity.y += local_z.y * 5 * moveDirection;
            this.velocity.z += local_z.z * 5 * moveDirection;
            this.currentJump = ""
            this.lastJump = t
        }
        
        if (this.currentRotation === "rotate left") {
            let rotationAngle = 0.1745; // 10 degrees in radians
            let quaternion = Quaternion.RotationZ(rotationAngle);
            let transform = this.cameraTarget.transform.getRightMultipliedByRotation(quaternion);
            this.cameraTarget.setTransform(transform);
        } else if (this.currentRotation === "rotate right") {
            let rotationAngle = -0.1745; // 10 degrees in radians
            let quaternion = Quaternion.RotationZ(rotationAngle);
            let transform = this.cameraTarget.transform.getRightMultipliedByRotation(quaternion);
            this.cameraTarget.setTransform(transform);
        }
        this.currentMovement = ""
        this.currentRotation = ""

        /*
         * MOVING THE CAMERA
         */

        // Define movement parameters
        const lagFactor = 0.5; // Smoothness control
        const distanceBehind = .7; // Distance behind the target
        const heightAbove = 1.5; // Height above the target
        const distForward = .3; // Distance in front of the target for focus point

        // Calculate target position and orientation
        let localY = this.cameraTarget.transform.rotation.getLocalY();
        let worldPosition = this.cameraTarget.worldPosition;
        let targetCameraPos = new Vec3(
            worldPosition.x - localY.x * distanceBehind,
            worldPosition.y - localY.y * distanceBehind,
            worldPosition.z + heightAbove
        );
        let focusPoint = V3(
            worldPosition.x + localY.x * distForward,
            worldPosition.y + localY.y * distForward,
            worldPosition.z + localY.z * distForward
        );
        let targetOrientation = NodeTransform3D.LookAt(targetCameraPos, focusPoint, V3(0, 0, 1));

        // Interpolate position and orientation
        const lerpFactor = Math.min(1, deltaTime / lagFactor);
        const newPos = this.camera.position.plus(targetCameraPos.minus(this.camera.position).times(lerpFactor));
        const newOrientation = Quaternion.Slerp(this.camera.pose.rotation, targetOrientation.rotation, lerpFactor);

        // Update camera
        this.camera.setPosition(newPos);
        this.camera.setPose(new NodeTransform3D(newPos, newOrientation, this.camera.pose.scale));
    }
}
